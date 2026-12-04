import { Controller, Get, Query } from '@nestjs/common';
import { HashtagService } from './hashtag.service';
import { SearchHashtagsQueryDto } from './dto/search-hashtags-query.dto';

@Controller('hashtag')
export class HashtagController {
  constructor(private readonly hashtagService: HashtagService) {}

  @Get()
  search(@Query() query: SearchHashtagsQueryDto) {
    return this.hashtagService.search(query);
  }
}
