import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

// Query params de GET /thread
export class ListThreadsQueryDto {
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    tagId?: number;

    // Hashtag elegido en el buscador (con o sin #); se combina con tagId
    @IsOptional()
    @IsString()
    @MaxLength(50)
    hashtag?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(50)
    limit: number = 20;
}
