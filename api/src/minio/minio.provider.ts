
import * as Minio from 'minio';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MinioProvider {
  constructor(
    private readonly config: ConfigService,
  ) {}

  createClient(): Minio.Client {
    return new Minio.Client({
      endPoint: this.config.getOrThrow<string>('MINIO_ENDPOINT'),
      port: Number(this.config.getOrThrow<string>('MINIO_PORT')),
      useSSL: this.config.get<string>('MINIO_USE_SSL') === 'true',
      accessKey: this.config.getOrThrow<string>('MINIO_ACCESS_KEY'),
      secretKey: this.config.getOrThrow<string>('MINIO_SECRET_KEY'),
      region: 'us-east-1',
    });
  }

  createPublicClient(): Minio.Client {
    return new Minio.Client({
      endPoint: this.config.getOrThrow<string>('MINIO_PUBLIC_ENDPOINT'),
      port: Number(this.config.getOrThrow<string>('MINIO_PUBLIC_PORT')),
      useSSL: this.config.get<string>('MINIO_PUBLIC_USE_SSL') === 'true',
      accessKey: this.config.getOrThrow<string>('MINIO_ACCESS_KEY'),
      secretKey: this.config.getOrThrow<string>('MINIO_SECRET_KEY'),
      region: 'us-east-1',
    });
  }
}
