import { PermissionEntity } from "@/modules/admin/system/permission/entities/permission.entity";
import { DataSource, In } from "typeorm";
import { RoleEntity } from "@/modules/admin/system/role/entities/role.entity";
import { Seeder } from "typeorm-extension";
import { permissions } from "./permission.seed";
import { roles } from "./role.seed";
import { WarehouseEntity } from "@/modules/admin/master-data/warehouse/entities/warehouse.entity";
import { warehouses } from "./warehouse.seed";
import { CategoryEntity } from "@/modules/admin/master-data/category/entities/category.entity";
import { categories } from "./category.seed";
import { users } from "./user.seed";
import { PasswordHasher } from "@nestjs/authentication";
import { UserEntity } from "@/modules/admin/system/user/entities/user.entity";
import { products } from "./product.seed";
import { UomEntity } from "@/modules/admin/master-data/uom/entities/uom.entity";
import { ProductEntity } from "@/modules/admin/master-data/product/entities/product.entity";
import { AttachmentDto } from "@/common/dto/attachment.dto";
import { uoms } from "./uom.seed";
import { StockEntity } from "@/modules/admin/inventory/stock/entities/stock.entity";
import { stocks } from "./stock.seed";
import { StockReceiptEntity } from "@/modules/admin/inventory/stock-receipt/entities/stock-receipt.entity";
import { StockReceiptItemEntity } from "@/modules/admin/inventory/stock-receipt/entities/stock-receipt-item.entity";
import { stockReceipts } from "./stock-receipt.seed";
import { StockAdjustmentEntity } from "@/modules/admin/inventory/stock-adjustment/entities/stock-adjustment.entity";
import { StockAdjustmentItemEntity } from "@/modules/admin/inventory/stock-adjustment/entities/stock-adjustment-item.entity";
import { stockAdjustments } from "./stock-adjustment.seed";
import { StockIssueEntity } from "@/modules/admin/inventory/stock-issue/entities/stock-issue.entity";
import { StockIssueItemEntity } from "@/modules/admin/inventory/stock-issue/entities/stock-issue-item.entity";
import { stockIssues } from "./stock-issue.seed";

export default class MainSeeder implements Seeder {
    private passwordHash = new PasswordHasher();
    public async run(database: DataSource): Promise<void> {
        // Permission seed
        const permissionRepository = database.getRepository(PermissionEntity);

        for (const permission of permissions) {
            let parent = await permissionRepository.findOne({
                where: {
                    name: permission.name,
                },
            });
            if (!parent) {
                parent = await permissionRepository.save(
                    permissionRepository.create({
                        name: permission.name,
                        parentId: null,
                    }),
                );
            }
            
            for(const childName of permission.children) {
                const existingChild = await permissionRepository.findOne({
                    where: {
                        name: childName,
                    },
                });
                if (!existingChild) {
                    await permissionRepository.save(
                        permissionRepository.create({
                            name: childName,
                            parentId: parent.id,
                        }),
                    );
                }
            }
        }

        // Role seed
        await database.transaction(async (manager) => {
            const roleRepository = manager.getRepository(RoleEntity);
            const permissionRepository = manager.getRepository(PermissionEntity);
    
            for (const role of roles) {
                const existingRole = await roleRepository.findOne({
                    where: { nameEn: role.nameEn },
                });
                if (existingRole) continue;
    
                const permissionNames = [...new Set(role.permissions)];
                const assignedPermissions = await permissionRepository.find({
                    where: { name: In(permissionNames) },
                });
                const foundNames = new Set(assignedPermissions.map((permission) => permission.name));
                const missingNames = permissionNames.filter((name) => !foundNames.has(name));
    
                if (missingNames.length > 0) {
                    throw new Error(
                        `Cannot seed role "${role.nameEn}": missing permissions: ${missingNames.join(', ')}`,
                    );
                }
    
                const entity = roleRepository.create({
                    nameEn: role.nameEn,
                    nameKh: role.nameKh,
                });
                entity.permissions = Promise.resolve(assignedPermissions);
                await roleRepository.save(entity);
            }
        });

        // Warehouse seed
        await database.manager.save(WarehouseEntity, warehouses);

        // User seed
        await database.transaction(async (manager) => {
            for (const user of users) {
                const { roles, warehouses, ...userData } = user;

                // 1. Check existing user
                const existingUser = await manager.findOneBy(UserEntity, {
                    username: userData.username,
                });

                if (existingUser) {
                    console.log(`User already exists: ${userData.username}`);
                    continue;
                }

                // 2. Find roles
                const roleEntities = roles.length
                    ? await manager.findBy(RoleEntity, {
                        nameEn: In(roles),
                    })
                    : [];

                // 3. Validate roles
                const missingRoles = roles.filter(
                    (name) => !roleEntities.some(
                        (role) => role.nameEn === name,
                    ),
                );

                if (missingRoles.length) {
                    throw new Error(
                        `Roles not found: ${missingRoles.join(', ')}`,
                    );
                }

                // 4. Find warehouses
                const warehouseEntities = warehouses.length
                    ? await manager.findBy(WarehouseEntity, {
                        code: In(warehouses),
                    })
                    : [];

                // 5. Validate warehouses
                const missingWarehouses = warehouses.filter(
                    (code) => !warehouseEntities.some(
                        (warehouse) => warehouse.code === code,
                    ),
                );

                if (missingWarehouses.length) {
                    throw new Error(
                        `Warehouses not found: ${missingWarehouses.join(', ')}`,
                    );
                }

                // 6. Create user
                const userEntity = manager.create(UserEntity, {
                    ...userData,
                    password: await this.passwordHash.hash(
                        userData.password,
                    ),
                });

                // 7. Assign relationships
                userEntity.roles = Promise.resolve(roleEntities);
                userEntity.warehouses = Promise.resolve(warehouseEntities);

                // 8. Save user
                const users = await manager.save(UserEntity, userEntity);

                console.log(`User created: ${userData.username}`);
            }
        });

        // Category seed
        await database.manager.save(CategoryEntity, categories);

        // Uom seed
        await database.manager.save(UomEntity, uoms);

        interface IProduct {
            code: string;
            nameEn: string;
            nameKh: string;
            categoryId: string;
            uomId: string;
            createdById: string | null;
            status: boolean;
            thumbnail?: AttachmentDto;
        }

        const productItems: IProduct[] = [];

        for (const product of products) {
            const category = await database.manager.findOneBy(
                CategoryEntity,
                {
                    code: product.category,
                },
            );

            if (!category) {
                continue;
            }

            for (const item of product.products) {
                const uom = await database.manager.findOneBy(
                    UomEntity,
                    {
                        code: item.uom,
                    },
                );

                if (!uom) {
                    continue;
                }

                productItems.push({
                    categoryId: category.id,
                    uomId: uom.id,
                    code: item.code,
                    nameEn: item.nameEn,
                    nameKh: item.nameKh,
                    createdById: null,
                    status: true,
                });
            }
        }
        await database.manager.save(ProductEntity, productItems);

        // Stock seed
        await database.transaction(async (manager) => {
            const warehouseRepository = manager.getRepository(WarehouseEntity);
            const productRepository = manager.getRepository(ProductEntity);
            const stockRepository = manager.getRepository(StockEntity);

            const existWarehouses = await warehouseRepository.findBy({
                code: In(warehouses.map(({ code }) => code )),
            });

            const existingProducts = await productRepository.findBy({
                code: In(stocks.map(({ code }) => code )),
            });

            if (!existWarehouses.length || !existingProducts.length) {
                return;
            } 

            const productMap = new Map(
                existingProducts.map((product) => [product.code, product]),
            );

            const stockEntity: StockEntity[] = [];
            for (const warehouse of existWarehouses) {
                for (const item of stocks) {
                    const product = productMap.get(item.code);
                    if (!product) {
                        continue;
                    }

                    stockEntity.push(
                        stockRepository.create({
                            warehouseId: warehouse.id,
                            productId: product.id,
                            receiveQuantity: item.receipt,
                            issueQuantity: item.issue,
                            transferQuantity: item.transfer,
                            adjustmentQuantity: item.adjustment,
                        }),
                    )
                }
            }
            if (stockEntity.length) {
                await stockRepository.insert(stockEntity);
            }
        });

        // Stock receipt seed
        await database.transaction(async (manager) => {
            const warehouseRepository = manager.getRepository(WarehouseEntity);
            const productRepository = manager.getRepository(ProductEntity);
            const receiptRepository = manager.getRepository(StockReceiptEntity);
            const receiptItemRepository = manager.getRepository(StockReceiptItemEntity);
            const userRepository = manager.getRepository(UserEntity);

            const user = await userRepository.findOneBy({
                isSuperUser: true,
            });

            const warehouseCodes = [
                ...new Set(stockReceipts.map(({ warehouse }) => warehouse)),
            ];

            const productCodes = [
                ...new Set(
                    stockReceipts.flatMap(({ items }) =>
                        items.map(({ product }) => product),
                    ),
                ),
            ];

            const documentNumbers = stockReceipts.map(
                ({ documentNumber }) => documentNumber,
            );

            // Load existing data
            const warehouses = await warehouseRepository.findBy({
                code: In(warehouseCodes),
            });

            const products = await productRepository.findBy({
                code: In(productCodes),
            });

            const existingReceipts = await receiptRepository.findBy({
                documentNumber: In(documentNumbers),
            });

            // Prepare lookup maps
            const warehouseMap = new Map(
                warehouses.map(({ code, id }) => [code, id]),
            );

            const productMap = new Map(
                products.map(({ code, id }) => [code, id]),
            );

            const existingDocumentNumbers = new Set(
                existingReceipts.map(({ documentNumber }) => documentNumber),
            );

            let totalReceipts = 0;
            let totalItems = 0;

            for (const stockReceipt of stockReceipts) {
                // Prevent duplicate documents
                if (existingDocumentNumbers.has(stockReceipt.documentNumber)) {
                    continue;
                }

                const warehouseId = warehouseMap.get(stockReceipt.warehouse);

                if (!warehouseId) {
                    throw new Error(
                        `Warehouse ${stockReceipt.warehouse} not found.`,
                    );
                }

                // Prepare receipt items
                const items = stockReceipt.items.map((item) => {
                    const productId = productMap.get(item.product);

                    if (!productId) {
                        throw new Error(
                            `Product ${item.product} not found.`,
                        );
                    }

                    return {
                        productId,
                        quantity: item.quantity,
                        unitCost: item.unitCost,
                        note: item.note,
                    };
                });

                // Create stock receipt
                const receipt = await receiptRepository.save(
                    receiptRepository.create({
                        documentNumber: stockReceipt.documentNumber,
                        warehouseId,
                        receiptDate: stockReceipt.receiptDate,
                        referenceNo: stockReceipt.referenceNo,
                        description: stockReceipt.description,
                        status: stockReceipt.status,
                        totalQuantity: items.reduce(
                            (total, item) => total + item.quantity,
                            0,
                        ),
                        createdById: user.id,
                    }),
                );

                // Bulk insert stock receipt items
                if (items.length) {
                    await receiptItemRepository.insert(
                        items.map((item) => ({
                            ...item,
                            stockReceiptId: receipt.id,
                        })),
                    );
                }

                existingDocumentNumbers.add(stockReceipt.documentNumber);

                totalReceipts++;
                totalItems += items.length;
            }

            console.log(
                `[Stock Receipt Seed] Successfully seeded ${totalReceipts} receipts and ${totalItems} items.`,
            );
        });

        // Stock Adjustment seed
        await database.transaction(async (manager) => {
            const warehouseRepository = manager.getRepository(WarehouseEntity);
            const productRepository = manager.getRepository(ProductEntity);
            const adjustmentRepository = manager.getRepository(StockAdjustmentEntity);
            const adjustmentItemRepository = manager.getRepository(StockAdjustmentItemEntity);
            const userRepository = manager.getRepository(UserEntity);

            const user = await userRepository.findOneBy({
                isSuperUser: true,
            });

            const warehouseCodes = [
                ...new Set(stockReceipts.map(({ warehouse }) => warehouse)),
            ];

            const productCodes = [
                ...new Set(
                    stockReceipts.flatMap(({ items }) =>
                        items.map(({ product }) => product),
                    ),
                ),
            ];

            const documentNumbers = stockReceipts.map(
                ({ documentNumber }) => documentNumber,
            );

            // Load existing data
            const warehouses = await warehouseRepository.findBy({
                code: In(warehouseCodes),
            });

            const products = await productRepository.findBy({
                code: In(productCodes),
            });

            const existingAdjstments = await adjustmentRepository.findBy({
                documentNumber: In(documentNumbers),
            });

            // Prepare lookup maps
            const warehouseMap = new Map(
                warehouses.map(({ code, id }) => [code, id]),
            );

            const productMap = new Map(
                products.map(({ code, id }) => [code, id]),
            );

            const existingDocumentNumbers = new Set(
                existingAdjstments.map(({ documentNumber }) => documentNumber),
            );

            let totalAdjustments = 0;
            let totalItems = 0;

            for (const stockAdjustment of stockAdjustments) {
                // Prevent duplicate documents
                if (existingDocumentNumbers.has(stockAdjustment.documentNumber)) {
                    continue;
                }

                const warehouseId = warehouseMap.get(stockAdjustment.warehouse);

                if (!warehouseId) {
                    throw new Error(
                        `Warehouse ${stockAdjustment.warehouse} not found.`,
                    );
                }

                // Prepare adjustment items
                const items = stockAdjustment.items.map((item) => {
                    const productId = productMap.get(item.product);

                    if (!productId) {
                        throw new Error(
                            `Product ${item.product} not found.`,
                        );
                    }

                    return {
                        productId,
                        quantity: item.quantity,
                        unitCost: item.unitCost,
                        note: item.note,
                    };
                });

                // Create stock adjustment
                const adjustment = await adjustmentRepository.save(
                    adjustmentRepository.create({
                        documentNumber: stockAdjustment.documentNumber,
                        warehouseId,
                        adjustmentDate: stockAdjustment.adjustmentDate,
                        description: stockAdjustment.description,
                        status: stockAdjustment.status,
                        totalQuantity: items.reduce(
                            (total, item) => total + item.quantity,
                            0,
                        ),
                        createdById: user.id,
                    }),
                );

                // Bulk insert stock adjustment items
                if (items.length) {
                    await adjustmentItemRepository.insert(
                        items.map((item) => ({
                            ...item,
                            stockAdjustmentId: adjustment.id,
                        })),
                    );
                }

                existingDocumentNumbers.add(adjustment.documentNumber);

                totalAdjustments++;
                totalItems += items.length;
            }

            console.log(
                `[Stock Adjustment Seed] Successfully seeded ${totalAdjustments} adjustments and ${totalItems} items.`,
            );
        });

        // Stock Issue seed
        await database.transaction(async (manager) => {
            const warehouseRepository = manager.getRepository(WarehouseEntity);
            const productRepository = manager.getRepository(ProductEntity);
            const issueRepository = manager.getRepository(StockIssueEntity);
            const issueItemRepository = manager.getRepository(StockIssueItemEntity);
            const userRepository = manager.getRepository(UserEntity);

            const user = await userRepository.findOneBy({
                isSuperUser: true,
            });

            const warehouseCodes = [
                ...new Set(stockReceipts.map(({ warehouse }) => warehouse)),
            ];

            const productCodes = [
                ...new Set(
                    stockReceipts.flatMap(({ items }) =>
                        items.map(({ product }) => product),
                    ),
                ),
            ];

            const documentNumbers = stockReceipts.map(
                ({ documentNumber }) => documentNumber,
            );

            // Load existing data
            const warehouses = await warehouseRepository.findBy({
                code: In(warehouseCodes),
            });

            const products = await productRepository.findBy({
                code: In(productCodes),
            });

            const existingAdjstments = await issueRepository.findBy({
                documentNumber: In(documentNumbers),
            });

            // Prepare lookup maps
            const warehouseMap = new Map(
                warehouses.map(({ code, id }) => [code, id]),
            );

            const productMap = new Map(
                products.map(({ code, id }) => [code, id]),
            );

            const existingDocumentNumbers = new Set(
                existingAdjstments.map(({ documentNumber }) => documentNumber),
            );

            let totalIssues = 0;
            let totalItems = 0;

            for (const stockIssue of stockIssues) {
                // Prevent duplicate documents
                if (existingDocumentNumbers.has(stockIssue.documentNumber)) {
                    continue;
                }

                const warehouseId = warehouseMap.get(stockIssue.warehouse);

                if (!warehouseId) {
                    throw new Error(
                        `Warehouse ${stockIssue.warehouse} not found.`,
                    );
                }

                // Prepare issue items
                const items = stockIssue.items.map((item) => {
                    const productId = productMap.get(item.product);

                    if (!productId) {
                        throw new Error(
                            `Product ${item.product} not found.`,
                        );
                    }

                    return {
                        productId,
                        quantity: item.quantity,
                        unitCost: item.unitCost,
                        note: item.note,
                    };
                });

                // Create stock issue
                const issue = await issueRepository.save(
                    issueRepository.create({
                        documentNumber: stockIssue.documentNumber,
                        warehouseId,
                        issueDate: stockIssue.issueDate,
                        description: stockIssue.description,
                        status: stockIssue.status,
                        totalQuantity: items.reduce(
                            (total, item) => total + item.quantity,
                            0,
                        ),
                        createdById: user.id,
                    }),
                );

                // Bulk insert stock issue items
                if (items.length) {
                    await issueItemRepository.insert(
                        items.map((item) => ({
                            ...item,
                            stockIssueId: issue.id,
                        })),
                    );
                }

                existingDocumentNumbers.add(issue.documentNumber);

                totalIssues++;
                totalItems += items.length;
            }

            console.log(
                `[Stock Issue Seed] Successfully seeded ${totalIssues} issues and ${totalItems} items.`,
            );
        });
    }
}