import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class PhoneDto {
  @Matches(/^1\d{10}$/)
  phone!: string;
}

export class LoginDto extends PhoneDto {
  @Matches(/^\d{6}$/)
  code!: string;
}

export class EmailDto {
  @IsEmail()
  email!: string;
}

export class EmailLoginDto extends EmailDto {
  @Matches(/^\d{6}$/)
  code!: string;
}

export class PasswordLoginDto {
  @IsString()
  @MinLength(3)
  identifier!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}

export class IdentifierDto {
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  identifier!: string;
}

export class IdentifierCodeDto extends IdentifierDto {
  @Matches(/^\d{6}$/)
  code!: string;
}

export class SetAccountDto {
  @Matches(/^[A-Za-z0-9]{3,30}$/)
  username!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @MinLength(8)
  confirmPassword!: string;
}
