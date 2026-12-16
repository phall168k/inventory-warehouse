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
                await manager.save(UserEntity, userEntity);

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
    }
}