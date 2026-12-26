import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import {
  AdminUpdateMemberInput,
  adminUpdateMemberSchema,
  CreateCategoryInput,
  createCategorySchema,
  UpdateCategoryInput,
  updateCategorySchema,
} from '@ethswap/contracts';
import {
  AuthUser,
  CurrentUser,
  RequestId,
  RequireCapabilities,
} from '../../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AdminService } from './admin.service';

@ApiTags('Admin')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @RequireCapabilities('admin:view_dashboard')
  getDashboard() {
    return this.adminService.getDashboardMetrics();
  }

  @Get('members')
  @RequireCapabilities('admin:manage_members')
  searchMembers(
    @Query('q') q?: string,
    @Query('status') status?: string,
    @Query('role') role?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.searchMembers({
      q,
      status,
      role,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @Get('members/:id')
  @RequireCapabilities('admin:manage_members')
  getMember(@Param('id') id: string) {
    return this.adminService.getMemberById(id);
  }

  @Patch('members/:id')
  @RequireCapabilities('admin:manage_members')
  updateMember(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(adminUpdateMemberSchema))
    body: AdminUpdateMemberInput,
    @RequestId() requestId: string,
  ) {
    return this.adminService.updateMember(id, user.id, body, requestId);
  }

  @Get('categories')
  @RequireCapabilities('admin:manage_categories')
  listCategories() {
    return this.adminService.listAllCategories();
  }

  @Post('categories')
  @RequireCapabilities('admin:manage_categories')
  createCategory(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createCategorySchema)) body: CreateCategoryInput,
    @RequestId() requestId: string,
  ) {
    return this.adminService.createCategory(user.id, body, requestId);
  }

  @Patch('categories/:id')
  @RequireCapabilities('admin:manage_categories')
  updateCategory(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateCategorySchema)) body: UpdateCategoryInput,
    @RequestId() requestId: string,
  ) {
    return this.adminService.updateCategory(id, user.id, body, requestId);
  }

  @Get('settings')
  @RequireCapabilities('admin:manage_settings')
  listSettings() {
    return this.adminService.listSettings();
  }

  @Patch('settings/:key')
  @RequireCapabilities('admin:manage_settings')
  upsertSetting(
    @Param('key') key: string,
    @CurrentUser() user: AuthUser,
    @Body() body: { value: Prisma.InputJsonValue; description?: string },
    @RequestId() requestId: string,
  ) {
    return this.adminService.upsertSetting(
      user.id,
      key,
      body.value,
      body.description,
      requestId,
    );
  }
}
