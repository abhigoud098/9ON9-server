import {
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiResponse } from '@nestjs/swagger';
import { PrismaModule, PrismaService } from '../prisma';
import { Endpoint } from '../customer/http';
import { RestaurantsService } from './restaurants.service';
import { MenuService } from './menu.service';
import {
  CatalogId,
  MenuQuery,
  RestaurantQuery,
  SearchQuery,
} from './query.dto';
import {
  ServiceView,
  RestaurantPage,
  RestaurantView,
  GroupView,
  CategoryView,
  ItemView,
  SearchView,
} from './responses';

const demo =
  'Fictional catalog. Prices in INR, ratings, availability, fees and times are simulated.';
function catalog(data: object) {
  return { prototype: demo, ...data };
}

@ApiTags('Demo services')
@Controller('api/v1/services')
export class ServicesController {
  constructor(private readonly db: PrismaService) {}
  @Get()
  @Endpoint('Services including Coming Soon categories', ServiceView, 200, true)
  list() {
    return this.db.service.findMany({
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    });
  }
  @Get(':id')
  @Endpoint('Service details', ServiceView)
  async get(@Param() { id }: CatalogId) {
    const row = await this.db.service.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Service not found');
    return row;
  }
}
@ApiTags('Fictional restaurants and menus')
@ApiResponse({ status: 404, description: 'Missing or inactive catalog entry' })
@Controller('api/v1')
export class CatalogController {
  constructor(
    private restaurants: RestaurantsService,
    private menu: MenuService,
  ) {}
  @Get('restaurants')
  @Endpoint(
    'Browse fictional restaurants and simulated estimates',
    RestaurantPage,
  )
  async list(@Query() query: RestaurantQuery) {
    return catalog(await this.restaurants.list(query));
  }
  @Get('restaurants/:id')
  @Endpoint('Restaurant details and simulated fees', RestaurantView)
  async get(@Param() { id }: CatalogId) {
    return catalog(await this.restaurants.get(id));
  }
  @Get('restaurants/:id/menu')
  @Endpoint('Demo menu grouped by active category', GroupView, 200, true)
  async grouped(@Param() { id }: CatalogId, @Query() query: MenuQuery) {
    return (await this.menu.grouped(id, query)).map(catalog);
  }
  @Get('restaurants/:id/menu/categories')
  @Endpoint('Active categories in display order', CategoryView, 200, true)
  categories(@Param() { id }: CatalogId) {
    return this.menu.categories(id);
  }
  @Get('menu-items/:id')
  @Endpoint('Demo dish with effective availability', ItemView)
  async item(@Param() { id }: CatalogId) {
    return catalog(await this.menu.get(id));
  }
  @Get('search')
  @Endpoint(
    'Search restaurants and dishes, paginated separately. Vegetarian filters dishes only.',
    SearchView,
  )
  async search(@Query() query: SearchQuery) {
    const [restaurants, menuItems] = await Promise.all([
      this.restaurants.list({ ...new RestaurantQuery(), ...query }),
      this.menu.search(query),
    ]);
    return catalog({ restaurants, menuItems });
  }
}
@Module({ imports: [PrismaModule], controllers: [ServicesController] })
export class ServicesModule {}
@Module({
  imports: [PrismaModule],
  providers: [RestaurantsService],
  exports: [RestaurantsService],
})
export class RestaurantsModule {}
@Module({
  imports: [PrismaModule],
  providers: [MenuService],
  exports: [MenuService],
})
export class MenuModule {}
@Module({
  imports: [ServicesModule, RestaurantsModule, MenuModule],
  controllers: [CatalogController],
})
export class CatalogModule {}
