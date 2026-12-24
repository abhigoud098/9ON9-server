import { Body, Controller, Post, HttpCode, UseGuards } from '@nestjs/common';
import { ApiTags, ApiProperty, ApiResponse } from '@nestjs/swagger';
import { Endpoint, Protected } from '../http';
import { Register, Login, Refresh, Tokens } from '../dto';
import { CustomerAuthService } from './auth.service';
import { TokensService } from './tokens.service';
import { AuthRateGuard, CurrentUser } from './guards';

class LogoutResult {
  @ApiProperty() revoked: boolean;
}

@ApiTags('Customer authentication')
@Controller('api/v1/auth')
@UseGuards(AuthRateGuard)
@ApiResponse({ status: 429, description: 'Too many requests' })
export class CustomerAuthController {
  constructor(
    private auth: CustomerAuthService,
    private tokens: TokensService,
  ) {}
  @Post('register')
  @Endpoint('Create a customer and sign in', Tokens, 201)
  @ApiResponse({ status: 409, description: 'Phone already registered' })
  register(@Body() input: Register) {
    return this.auth.register(input);
  }
  @Post('login')
  @HttpCode(200)
  @Endpoint('Sign in with phone and password', Tokens)
  login(@Body() input: Login) {
    return this.auth.login(input);
  }
  @Post('refresh')
  @HttpCode(200)
  @Endpoint('Exchange a single-use refresh token', Tokens)
  refresh(@Body() input: Refresh) {
    return this.tokens.rotate(input.refreshToken);
  }
  @Post('logout')
  @HttpCode(200)
  @Protected()
  @Endpoint('Revoke the current session', LogoutResult)
  logout(@CurrentUser() user: { sub: number; sid: string }) {
    return this.tokens.logout(user);
  }
}
