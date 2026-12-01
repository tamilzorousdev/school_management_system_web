import type { CanteenReportName, ReportRange } from '../api-people'
import { ReportsPaymentModesView, ReportsPeakHoursView, ReportsSlotsView } from './reports-mix'
import {
  ReportsPurchasesView,
  ReportsStockView,
  ReportsWalletView,
  ReportsWasteView,
} from './reports-operations'
import { ReportsFeedbackView, ReportsProfitView, ReportsStaffView } from './reports-people'
import { ReportsCategoriesView, ReportsItemsView, ReportsSalesView } from './reports-sales'

export function ReportsView({ report, range }: { report: CanteenReportName; range: ReportRange }) {
  switch (report) {
    case 'sales':
      return <ReportsSalesView range={range} />
    case 'items':
      return <ReportsItemsView range={range} />
    case 'categories':
      return <ReportsCategoriesView range={range} />
    case 'payment-modes':
      return <ReportsPaymentModesView range={range} />
    case 'slots':
      return <ReportsSlotsView range={range} />
    case 'peak-hours':
      return <ReportsPeakHoursView range={range} />
    case 'wallet':
      return <ReportsWalletView range={range} />
    case 'stock':
      return <ReportsStockView range={range} />
    case 'purchases':
      return <ReportsPurchasesView range={range} />
    case 'waste':
      return <ReportsWasteView range={range} />
    case 'staff':
      return <ReportsStaffView range={range} />
    case 'feedback':
      return <ReportsFeedbackView range={range} />
    case 'profit-summary':
      return <ReportsProfitView range={range} />
  }
}
