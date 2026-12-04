import { Injectable } from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { SearchHashtagsQueryDto } from './dto/search-hashtags-query.dto';
import { normalizeHashtag } from './hashtag.util';
import { visibleThreadWhere } from '../thread/visibility';

// Candidatos que se leen de la BD antes de reordenar (los que empiezan por el texto van primero)
const CANDIDATES = 50;

@Injectable()
export class HashtagService {
  constructor(private readonly prisma: PrismaService) {}

  // Autocompletado: hashtags que contienen el texto, con el nº de hilos visibles de cada uno.
  // Solo se sugieren los que tienen algún hilo visible, para no llevar a un listado vacío
  async search({ q, limit }: SearchHashtagsQueryDto) {
    const term = normalizeHashtag(q ?? '');

    const rows = await this.prisma.hashtag.findMany({
      where: {
        threads: { some: visibleThreadWhere },
        ...(term && { name: { contains: term } }),
      },
      select: {
        id: true,
        name: true,
        _count: { select: { threads: { where: visibleThreadWhere } } },
      },
      orderBy: { threads: { _count: 'desc' } },
      take: CANDIDATES,
    });

    return rows
      .map(({ _count, ...hashtag }) => ({ ...hashtag, threadCount: _count.threads }))
      .sort(
        (a, b) =>
          Number(b.name.startsWith(term)) - Number(a.name.startsWith(term)) ||
          b.threadCount - a.threadCount ||
          a.name.localeCompare(b.name),
      )
      .slice(0, limit);
  }
}
