import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiTags, ApiResponse } from '@nestjs/swagger';
import { CurrentUser } from '../auth/guards';
import { Profile, UpdateProfile } from '../dto';
import { Endpoint, Protected } from '../http';
import { ProfileService } from './profile.service';

@ApiTags('Customer profile')
@Controller('api/v1/users/me')
@Protected()
export class ProfileController {
  constructor(private profiles: ProfileService) {}
  @Get()
  @Endpoint('Get my profile', Profile)
  get(@CurrentUser() user: { sub: number }) {
    return this.profiles.get(user.sub);
  }
  @Patch()
  @Endpoint('Update my profile', Profile)
  @ApiResponse({ status: 409, description: 'Phone already registered' })
  update(@CurrentUser() user: { sub: number }, @Body() input: UpdateProfile) {
    return this.profiles.update(user.sub, input);
  }
}
