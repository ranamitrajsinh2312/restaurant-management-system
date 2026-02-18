'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import {
    Users,
    Store,
    Table as TableIcon,
    ListTree,
    Pizza,
    ClipboardList,
    ShoppingBag,
    LayoutDashboard
} from 'lucide-react';

const Sidebar = () => {
    const pathname = usePathname();
    const { user } = useAuth();

    const role = user?.Role;

    const routes = [
        {
            label: 'Dashboard',
            icon: LayoutDashboard,
            href: '/dashboard',
            roles: ['Manager', 'Waiter', 'Chef', 'Cashier'],
        },
        {
            label: 'Users',
            icon: Users,
            href: '/users',
            roles: ['Manager'],
        },
        {
            label: 'Restaurants',
            icon: Store,
            href: '/restaurants',
            roles: ['Manager'],
        },
        {
            label: 'Tables',
            icon: TableIcon,
            href: '/tables',
            roles: ['Manager', 'Waiter', 'Cashier'],
        },
        {
            label: 'Menu Categories',
            icon: ListTree,
            href: '/menu-categories',
            roles: ['Manager', 'Waiter', 'Chef'],
        },
        {
            label: 'Menu Items',
            icon: Pizza,
            href: '/menu-items',
            roles: ['Manager', 'Waiter', 'Chef'],
        },
        {
            label: 'Orders',
            icon: ClipboardList,
            href: '/orders',
            roles: ['Manager', 'Waiter', 'Chef', 'Cashier'],
        },
        {
            label: 'Order Items',
            icon: ShoppingBag,
            href: '/order-items',
            roles: ['Manager', 'Waiter', 'Chef', 'Cashier'],
        },
    ];

    const filteredRoutes = routes.filter((route) =>
        role && route.roles.includes(role)
    );

    return (
        <div className="flex flex-col h-full bg-white border-r border-gray-200">
            <div className="p-6">
                <h1 className="text-xl font-bold tracking-tight text-gray-900">RestoManager</h1>
            </div>
            <div className="flex-1 px-3 space-y-1">
                {filteredRoutes.map((route) => (
                    <Link
                        key={route.href}
                        href={route.href}
                        className={cn(
                            'flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                            pathname === route.href
                                ? 'bg-gray-100 text-gray-900 border border-gray-200'
                                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                        )}
                    >
                        <route.icon className="w-5 h-5 mr-3" />
                        {route.label}
                    </Link>
                ))}
            </div>
        </div>
    );
};

export default Sidebar;
