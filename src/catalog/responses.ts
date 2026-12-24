import { ApiProperty as Field } from '@nestjs/swagger';
class Named {
  @Field() id: number;
  @Field() name: string;
  @Field() isActive: boolean;
}
export class ServiceView extends Named {
  @Field() slug: string;
  @Field() description: string;
  @Field() icon: string;
  @Field() displayOrder: number;
}
export class RestaurantView extends Named {
  @Field() slug: string;
  @Field() serviceId: number;
  @Field() description: string;
  @Field() address: string;
  @Field() imageUrl: string;
  @Field({ type: [String] }) cuisines: string[];
  @Field({ nullable: true }) rating: number;
  @Field() deliveryFee: string;
  @Field() minimumOrder: string;
  @Field() estimatedDeliveryMinutes: number;
  @Field() opensAt: string;
  @Field() closesAt: string;
  @Field() isAvailable: boolean;
}
export class ItemView extends Named {
  @Field() restaurantId: number;
  @Field() categoryId: number;
  @Field() description: string;
  @Field() imageUrl: string;
  @Field() price: string;
  @Field() isVegetarian: boolean;
  @Field() isAvailable: boolean;
  @Field() isOrderable: boolean;
}
export class CategoryView extends Named {
  @Field() restaurantId: number;
  @Field() displayOrder: number;
}
export class GroupView extends CategoryView {
  @Field({ type: [ItemView] }) items: ItemView[];
}
class Metadata {
  @Field() page: number;
  @Field() limit: number;
  @Field() total: number;
  @Field() totalPages: number;
}
export class RestaurantPage {
  @Field({ type: [RestaurantView] }) items: RestaurantView[];
  @Field() meta: Metadata;
}
class ItemPage {
  @Field({ type: [ItemView] }) items: ItemView[];
  @Field() meta: Metadata;
}
export class SearchView {
  @Field() restaurants: RestaurantPage;
  @Field() menuItems: ItemPage;
}
