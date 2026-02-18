'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/axios';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
    Users,
    Store,
    Table as TableIcon,
    ClipboardList,
    DollarSign,
    TrendingUp,
    ShoppingBag,
    CreditCard
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface DashboardStats {
    totalOrders: number;
    totalRevenue: number;
    activeOrders: number;
    occupiedTables: number;
    totalTables: number;
    todayOrders: number;
    todayRevenue: number;
    averageOrderValue: number;
}

interface RecentOrder {
    ID: string;
    OrderNumber: string;
    TableNumber: string;
    Status: string;
    TotalAmount: number;
    CreatedAt: string;
}

export default function DashboardPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState<DashboardStats>({
        totalOrders: 0,
        totalRevenue: 0,
        activeOrders: 0,
        occupiedTables: 0,
        totalTables: 0,
        todayOrders: 0,
        todayRevenue: 0,
        averageOrderValue: 0,
    });
    const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        setLoading(true);
        try {
            const [ordersRes, tablesRes] = await Promise.all([
                api.get('/orders'),
                api.get('/tables'),
            ]);

            const orders = ordersRes.data.data || [];
            const tables = tablesRes.data.data || [];

            // Calculate statistics
            const totalRevenue = orders.reduce((sum: number, order: any) => 
                sum + (order.TotalAmount || 0), 0
            );
            const activeOrders = orders.filter((o: any) => 
                o.Status !== 'paid'
            ).length;
            const occupiedTables = tables.filter((t: any) => 
                t.Status === 'occupied'
            ).length;

            // Today's stats
            const today = new Date().toDateString();
            const todayOrders = orders.filter((o: any) => 
                o.CreatedAt && new Date(o.CreatedAt).toDateString() === today
            );
            const todayRevenue = todayOrders.reduce((sum: number, order: any) => 
                sum + (order.TotalAmount || 0), 0
            );

            setStats({
                totalOrders: orders.length,
                totalRevenue,
                activeOrders,
                occupiedTables,
                totalTables: tables.length,
                todayOrders: todayOrders.length,
                todayRevenue,
                averageOrderValue: orders.length > 0 ? totalRevenue / orders.length : 0,
            });

            // Get recent orders
            setRecentOrders(
                orders
                    .sort((a: any, b: any) => 
                        new Date(b.CreatedAt || 0).getTime() - new Date(a.CreatedAt || 0).getTime()
                    )
                    .slice(0, 5)
            );
        } catch (error) {
            console.error('Failed to fetch dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    const statCards = [
        {
            title: "Today's Revenue",
            value: `$${stats.todayRevenue.toFixed(2)}`,
            icon: DollarSign,
            description: `${stats.todayOrders} orders today`,
            roles: ['Manager', 'Cashier'],
            color: 'text-green-600',
            bgColor: 'bg-green-50',
        },
        {
            title: 'Active Orders',
            value: stats.activeOrders.toString(),
            icon: ClipboardList,
            description: 'Orders in progress',
            roles: ['Manager', 'Waiter', 'Chef', 'Cashier'],
            color: 'text-blue-600',
            bgColor: 'bg-blue-50',
        },
        {
            title: 'Occupied Tables',
            value: `${stats.occupiedTables}/${stats.totalTables}`,
            icon: TableIcon,
            description: 'Table occupancy',
            roles: ['Manager', 'Waiter', 'Cashier'],
            color: 'text-purple-600',
            bgColor: 'bg-purple-50',
        },
        {
            title: 'Total Revenue',
            value: `$${stats.totalRevenue.toFixed(2)}`,
            icon: TrendingUp,
            description: `${stats.totalOrders} total orders`,
            roles: ['Manager'],
            color: 'text-orange-600',
            bgColor: 'bg-orange-50',
        },
        {
            title: 'Avg Order Value',
            value: `$${stats.averageOrderValue.toFixed(2)}`,
            icon: ShoppingBag,
            description: 'Per order average',
            roles: ['Manager', 'Cashier'],
            color: 'text-indigo-600',
            bgColor: 'bg-indigo-50',
        },
    ];

    const filteredStats = statCards.filter(stat =>
        user && stat.roles.includes(user.Role)
    );

    const getStatusColor = (status: string) => {
        const colors: Record<string, string> = {
            pending: 'bg-yellow-100 text-yellow-800',
            preparing: 'bg-blue-100 text-blue-800',
            served: 'bg-green-100 text-green-800',
            paid: 'bg-gray-100 text-gray-800',
        };
        return colors[status] || 'bg-gray-100 text-gray-800';
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Welcome back, {user?.UserName}</h1>
                <p className="text-muted-foreground text-sm">Here&apos;s what&apos;s happening at your restaurant today.</p>
            </div>

            {loading ? (
                <div className="text-center py-12">Loading dashboard...</div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                        {filteredStats.map((stat) => (
                            <Card key={stat.title} className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                                    <CardTitle className="text-sm font-medium text-gray-600">
                                        {stat.title}
                                    </CardTitle>
                                    <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                                        <stat.icon className={`w-4 h-4 ${stat.color}`} />
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{stat.value}</div>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {stat.description}
                                    </p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card className="border-gray-200 shadow-sm">
                            <CardHeader>
                                <CardTitle>Recent Orders</CardTitle>
                                <CardDescription>Latest orders from your restaurant</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {recentOrders.length === 0 ? (
                                    <div className="text-sm text-muted-foreground py-8 text-center border-2 border-dashed border-gray-100 rounded-lg">
                                        No orders yet. Orders will appear here.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {recentOrders.map((order) => (
                                            <div
                                                key={order.ID}
                                                className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                                            >
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-semibold">
                                                            #{order.OrderNumber}
                                                        </span>
                                                        <Badge className={getStatusColor(order.Status)}>
                                                            {order.Status}
                                                        </Badge>
                                                    </div>
                                                    <p className="text-sm text-muted-foreground mt-1">
                                                        Table {order.TableNumber}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-bold text-lg">
                                                        ${order.TotalAmount.toFixed(2)}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card className="border-gray-200 shadow-sm">
                            <CardHeader>
                                <CardTitle>Quick Stats</CardTitle>
                                <CardDescription>Performance overview</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-green-100 rounded-lg">
                                    <div>
                                        <p className="text-sm text-gray-600">Daily Revenue</p>
                                        <p className="text-2xl font-bold text-green-700">
                                            ${stats.todayRevenue.toFixed(2)}
                                        </p>
                                    </div>
                                    <DollarSign className="w-12 h-12 text-green-600 opacity-20" />
                                </div>
                                <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg">
                                    <div>
                                        <p className="text-sm text-gray-600">Average Order</p>
                                        <p className="text-2xl font-bold text-blue-700">
                                            ${stats.averageOrderValue.toFixed(2)}
                                        </p>
                                    </div>
                                    <ShoppingBag className="w-12 h-12 text-blue-600 opacity-20" />
                                </div>
                                <div className="flex items-center justify-between p-4 bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg">
                                    <div>
                                        <p className="text-sm text-gray-600">Table Occupancy</p>
                                        <p className="text-2xl font-bold text-purple-700">
                                            {stats.totalTables > 0 
                                                ? `${Math.round((stats.occupiedTables / stats.totalTables) * 100)}%`
                                                : '0%'
                                            }
                                        </p>
                                    </div>
                                    <TableIcon className="w-12 h-12 text-purple-600 opacity-20" />
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </>
            )}
        </div>
    );
}
