import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ListingStatus } from '@prisma/client';
import {
  CreateListingInput,
  createListingSchema,
  UpdateListingInput,
  updateListingSchema,
} from '@ethswap/contracts';
import {
  AuthUser,
  CurrentUser,
  Public,
  RequestId,
  RequireCapabilities,
} from '../../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ListingsService } from './listings.service';

@ApiTags('Listings')
@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Post()
  @RequireCapabilities('listing:create')
  createDraft(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createListingSchema)) body: CreateListingInput,
    @RequestId() requestId: string,
  ) {
    return this.listingsService.createDraft(user.id, user.status, body, requestId);
  }

  @Get('mine')
  @RequireCapabilities('listing:manage_own')
  listMine(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: ListingStatus,
  ) {
    return this.listingsService.listMine(user.id, status);
  }

  @Get('saved')
  listSaved(@CurrentUser() user: AuthUser) {
    return this.listingsService.listSaved(user.id);
  }

  @Public()
  @Get(':id')
  getById(
    @Param('id') id: string,
    @CurrentUser() user?: AuthUser,
  ) {
    return this.listingsService.getById(id, user?.id, user?.role);
  }

  @Patch(':id')
  @RequireCapabilities('listing:manage_own')
  update(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateListingSchema)) body: UpdateListingInput,
    @RequestId() requestId: string,
  ) {
    return this.listingsService.updateListing(
      id,
      user.id,
      user.status,
      body,
      requestId,
    );
  }

  @Post(':id/publish')
  @RequireCapabilities('listing:manage_own')
  publish(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @RequestId() requestId: string,
  ) {
    return this.listingsService.publishListing(id, user.id, user.status, requestId);
  }

  @Post(':id/archive')
  @RequireCapabilities('listing:manage_own')
  archive(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @RequestId() requestId: string,
  ) {
    return this.listingsService.archiveListing(id, user.id, requestId);
  }

  @Delete(':id')
  @RequireCapabilities('listing:manage_own')
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @RequestId() requestId: string,
  ) {
    return this.listingsService.removeListing(id, user.id, requestId);
  }

  @Post(':id/images/upload-url')
  @RequireCapabilities('listing:manage_own')
  createUploadUrl(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() body: { mimeType: string; sizeBytes: number; altText?: string },
  ) {
    return this.listingsService.createUploadUrl(id, user.id, body);
  }

  @Delete(':id/images/:imageId')
  @RequireCapabilities('listing:manage_own')
  deleteImage(
    @Param('id') id: string,
    @Param('imageId') imageId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.listingsService.deleteImage(id, imageId, user.id);
  }

  @Post(':id/saved')
  saveListing(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.listingsService.saveListing(user.id, id);
  }

  @Delete(':id/saved')
  unsaveListing(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.listingsService.unsaveListing(user.id, id);
  }
}
