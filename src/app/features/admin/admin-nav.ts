import { NavItem } from '../../layout/dashboard-shell/dashboard-shell.component';

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: 'Overview & KPIs', route: '/admin', icon: '📊' },
  { label: 'Buses Fleet', route: '/admin/buses', icon: '🚌' },
  { label: 'Routes & Stops', route: '/admin/routes', icon: '🗺️' },
  { label: 'Trip Schedules', route: '/admin/trips', icon: '🕒' },
  { label: 'Customers', route: '/admin/customers', icon: '👥' },
  { label: 'Bookings & PNRs', route: '/admin/bookings', icon: '🎫' },
  { label: 'Operators, Coupons & Refunds', route: '/admin/operations', icon: '🏷️' },
  { label: 'Reports & CSV', route: '/admin/reports', icon: '📈' }
];
