import { IsNotEmpty, IsString } from 'class-validator';

export class ResetRolesDto {
  @IsString()
  @IsNotEmpty()
  key!: string;
}
