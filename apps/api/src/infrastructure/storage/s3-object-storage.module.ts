import { Module } from "@nestjs/common";

import { S3ObjectStorageService } from "@/infrastructure/storage/s3-object-storage.service.js";
import { PublicMediaService } from "@/infrastructure/storage/public-media.service.js";

@Module({
  providers: [S3ObjectStorageService, PublicMediaService],
  exports: [S3ObjectStorageService, PublicMediaService],
})
export class S3ObjectStorageModule {}
