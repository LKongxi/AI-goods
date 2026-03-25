import { Controller, Get } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import type {
  DashboardStatsResp,
  DashboardOverviewResp,
} from '@shared/api.interface';

@Controller('api/dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  async getStats(): Promise<DashboardStatsResp> {
    return this.dashboardService.getDashboardStats();
  }

  @Get('overview')
  async getOverview(): Promise<DashboardOverviewResp> {
    return this.dashboardService.getDashboardOverview();
  }
}
