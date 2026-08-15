import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Put,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthGuard } from './auth.guard.js';
import { EmailDto, EmailLoginDto, IdentifierCodeDto, IdentifierDto, LoginDto, PasswordLoginDto, PhoneDto, SetAccountDto } from './auth.dtos.js';
import { AuthService } from './auth.service.js';
import type { AuthenticatedRequest, CookieRequest } from './auth.types.js';

const cookieBase = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('request-code')
  requestCode(@Body() input: PhoneDto) {
    return this.authService.requestCode(input.phone);
  }

  @Post('request-email-code')
  requestEmailCode(@Body() input: EmailDto) {
    return this.authService.requestEmailCode(input.email);
  }

  @Post('request-identifier-code')
  requestIdentifierCode(@Body() input: IdentifierDto) {
    return this.authService.requestIdentifierCode(input.identifier);
  }

  @Post('login')
  async login(@Body() input: LoginDto, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.login(input.phone, input.code);
    this.setSessionCookies(response, session);
    return session.response;
  }

  @Post('password-login')
  async passwordLogin(@Body() input: PasswordLoginDto, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.passwordLogin(input.identifier, input.password);
    this.setSessionCookies(response, session);
    return session.response;
  }

  @Post('code-login')
  async codeLogin(@Body() input: IdentifierCodeDto, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.codeLogin(input.identifier, input.code);
    this.setSessionCookies(response, session);
    return session.response;
  }

  @Post('register')
  async register(@Body() input: LoginDto, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.registerPhone(input.phone, input.code);
    this.setSessionCookies(response, session);
    return session.response;
  }

  @Post('email-register')
  async emailRegister(@Body() input: EmailLoginDto, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.registerEmail(input.email, input.code);
    this.setSessionCookies(response, session);
    return session.response;
  }

  @Post('register-identifier')
  async registerIdentifier(@Body() input: IdentifierCodeDto, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.registerIdentifier(input.identifier, input.code);
    this.setSessionCookies(response, session);
    return session.response;
  }

  @Post('email-login')
  async emailLogin(@Body() input: EmailLoginDto, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.emailLogin(input.email, input.code);
    this.setSessionCookies(response, session);
    return session.response;
  }

  @Post('refresh')
  async refresh(@Req() request: CookieRequest, @Res({ passthrough: true }) response: Response) {
    const refreshToken = request.cookies.bph_refresh;
    if (!refreshToken) {
      return this.authService.refresh('');
    }
    const session = await this.authService.refresh(refreshToken);
    this.setSessionCookies(response, session);
    return session.response;
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@Req() request: AuthenticatedRequest) {
    return request.auth.user;
  }

  @Put('me/account')
  @UseGuards(AuthGuard)
  setAccount(@Req() request: AuthenticatedRequest, @Body() input: SetAccountDto) {
    return this.authService.setAccount(request.auth.user.id, input);
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  @HttpCode(204)
  async logout(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) response: Response) {
    await this.authService.logout(request.auth.sessionId);
    response.clearCookie('bph_access', cookieBase);
    response.clearCookie('bph_refresh', cookieBase);
  }

  private setSessionCookies(
    response: Response,
    session: Awaited<ReturnType<AuthService['login']>>,
  ) {
    response.cookie('bph_access', session.accessToken, {
      ...cookieBase,
      expires: new Date(session.response.accessTokenExpiresAt),
    });
    response.cookie('bph_refresh', session.refreshToken, {
      ...cookieBase,
      expires: new Date(session.response.refreshTokenExpiresAt),
    });
  }
}
