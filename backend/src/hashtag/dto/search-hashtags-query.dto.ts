import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

// Query params de GET /hashtag (autocompletado del buscador del foro)
export class SearchHashtagsQueryDto {
    // Texto escrito por el usuario; vacío devuelve los más usados
    @IsOptional()
    @IsString()
    @MaxLength(50)
    q?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(20)
    limit: number = 10;
}
