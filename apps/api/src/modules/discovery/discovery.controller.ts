import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ListingCondition } from '@prisma/client';
import { Public } from '../../common/decorators/auth.decorators';
import { DiscoveryService } from './discovery.service';

@ApiTags('Discovery')
@Controller()
export class DiscoveryController {
  constructor(private readonly discoveryService: DiscoveryService) {}

  @Public()
  @Get('categories')
  listCategories() {
    return this.discoveryService.listPublicCategories();
  }

  @Public()
  @Get('listings')
  searchListings(
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('condition') condition?: ListingCondition,
    @Query('city') city?: string,
    @Query('area') area?: string,
    @Query('sort') sort?: 'newest' | 'updated' | 'relevance',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.discoveryService.searchListings({
      q,
      category,
      condition,
      city,
      area,
      sort,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 16,
    });
  }

  @Public()
  @Get('discovery/suggestions/:listingId')
  getSuggestions(@Param('listingId') listingId: string) {
    return this.discoveryService.getAdvisorySuggestions(listingId);
  }
}
