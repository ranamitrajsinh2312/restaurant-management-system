'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/axios';
import { Order, Table } from '@/types';
import { toast } from 'sonner';
import { Plus, MoreHorizontal, Pencil, Trash2, Eye, CreditCard, Receipt } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
    Table as TableUI,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { Input } from '@/components/ui/input';

const orderSchema = z.object({
    TableID: z.string().min(1, 'Table is required'),
    Status: z.enum(['pending', 'preparing', 'served', 'paid']),
});

const paymentSchema = z.object({
    PaidAmount: z.number().min(0, 'Amount must be positive'),
    PaymentMethod: z.enum(['cash', 'card', 'upi', 'other']),
});

type OrderFormValues = z.infer<typeof orderSchema>;
type PaymentFormValues = z.infer<typeof paymentSchema>;

export default function OrdersPage() {
    const { user } = useAuth();
    const [orders, setOrders] = useState<Order[]>([]);
    const [tables, setTables] = useState<Table[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

    const form = useForm<OrderFormValues>({
        resolver: zodResolver(orderSchema),
        defaultValues: {
            TableID: '',
            Status: 'pending',
        },
    });

    const paymentForm = useForm<PaymentFormValues>({
        resolver: zodResolver(paymentSchema),
        defaultValues: {
            PaidAmount: 0,
            PaymentMethod: 'cash',
        },
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [ordersRes, tablesRes] = await Promise.all([
                api.get('/orders'),
                api.get('/tables'),
            ]);
            setOrders(ordersRes.data.data || []);
            setTables(tablesRes.data.data || []);
        } catch {
            toast.error('Failed to fetch orders');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleFormSubmit = async (values: OrderFormValues) => {
        try {
            if (selectedOrder) {
                await api.patch(`/orders/${selectedOrder.ID}`, values);
                toast.success('Order updated successfully');
            } else {
                await api.post('/orders', values);
                toast.success('Order created successfully');
            }
            setIsDialogOpen(false);
            fetchData();
        } catch {
            toast.error('Failed to save order');
        }
    };

    const openCreateDialog = () => {
        setSelectedOrder(null);
        form.reset({
            TableID: tables.find(t => t.Status === 'free')?.ID || '',
            Status: 'pending',
        });
        setIsDialogOpen(true);
    };

    const openEditDialog = (order: Order) => {
        setSelectedOrder(order);
        form.reset({
            TableID: order.TableID,
            Status: order.Status,
        });
        setIsDialogOpen(true);
    };

    const openPaymentDialog = (order: Order) => {
        setSelectedOrder(order);
        paymentForm.reset({
            PaidAmount: order.TotalAmount,
            PaymentMethod: order.PaymentMethod || 'cash',
        });
        setIsPaymentDialogOpen(true);
    };

    const handlePayment = async (values: PaymentFormValues) => {
        if (!selectedOrder) return;
        try {
            await api.patch(`/orders/${selectedOrder.ID}`, {
                Status: 'paid',
                PaidAmount: values.PaidAmount,
                PaymentMethod: values.PaymentMethod,
                PaymentStatus: values.PaidAmount >= selectedOrder.TotalAmount ? 'paid' : 'partial',
            });
            toast.success('Payment recorded successfully');
            setIsPaymentDialogOpen(false);
            fetchData();
        } catch {
            toast.error('Failed to record payment');
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending': return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending</Badge>;
            case 'preparing': return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Preparing</Badge>;
            case 'served': return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Served</Badge>;
            case 'paid': return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">Paid</Badge>;
            default: return <Badge variant="outline">{status}</Badge>;
        }
    };

    const canUpdateStatus = (orderStatus: string) => {
        if (user?.Role === 'Manager') return true;
        if (user?.Role === 'Chef') return ['pending', 'preparing', 'served'].includes(orderStatus);
        if (user?.Role === 'Cashier') return orderStatus === 'served' || orderStatus === 'paid';
        return false;
    };

    const getAvailableStatuses = (currentStatus: string) => {
        if (user?.Role === 'Manager') return ['pending', 'preparing', 'served', 'paid'];
        if (user?.Role === 'Chef') return ['preparing', 'served'];
        if (user?.Role === 'Cashier') return ['paid'];
        return [currentStatus];
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
                    <p className="text-muted-foreground text-sm">Monitor and manage active customer orders</p>
                </div>
                {(user?.Role === 'Waiter' || user?.Role === 'Manager') && (
                    <Button onClick={openCreateDialog} className="flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        New Order
                    </Button>
                )}
            </div>

            <Card className="border-gray-200 shadow-sm overflow-hidden">
                <CardContent className="p-0">
                    <TableUI>
                        <TableHeader className="bg-gray-50/50">
                            <TableRow>
                                <TableHead>Order #</TableHead>
                                <TableHead>Table</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Total</TableHead>
                                <TableHead>Payment</TableHead>
                                <TableHead className="w-[150px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-8">Loading orders...</TableCell>
                                </TableRow>
                            ) : orders.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-8">No orders found.</TableCell>
                                </TableRow>
                            ) : (
                                orders.map((order) => (
                                    <TableRow key={order.ID}>
                                        <TableCell className="font-mono text-xs font-bold">{order.OrderNumber}</TableCell>
                                        <TableCell>Table {tables.find(t => t.ID === order.TableID)?.TableNumber || 'N/A'}</TableCell>
                                        <TableCell>{getStatusBadge(order.Status)}</TableCell>
                                        <TableCell>
                                            <div className="font-semibold">${order.TotalAmount.toFixed(2)}</div>
                                            {order.PaidAmount && order.PaidAmount > 0 && (
                                                <div className="text-xs text-green-600">Paid: ${order.PaidAmount.toFixed(2)}</div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {order.PaymentStatus === 'paid' ? (
                                                <Badge className="bg-green-100 text-green-800">Paid</Badge>
                                            ) : order.PaymentStatus === 'partial' ? (
                                                <Badge className="bg-orange-100 text-orange-800">Partial</Badge>
                                            ) : (
                                                <Badge className="bg-red-100 text-red-800">Unpaid</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Button variant="ghost" size="sm" asChild>
                                                    <Link href={`/order-items?orderId=${order.ID}`}>
                                                        <Eye className="w-4 h-4" />
                                                    </Link>
                                                </Button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="w-8 h-8 p-0">
                                                            <MoreHorizontal className="w-4 h-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                        {(user?.Role === 'Cashier' || user?.Role === 'Manager') && order.Status === 'served' && (
                                                            <>
                                                                <DropdownMenuItem onClick={() => openPaymentDialog(order)}>
                                                                    <CreditCard className="w-4 h-4 mr-2" /> Process Payment
                                                                </DropdownMenuItem>
                                                                <DropdownMenuSeparator />
                                                            </>
                                                        )}
                                                        {canUpdateStatus(order.Status) && (
                                                            <DropdownMenuItem onClick={() => openEditDialog(order)}>
                                                                <Pencil className="w-4 h-4 mr-2" /> Update Status
                                                            </DropdownMenuItem>
                                                        )}
                                                        {(user?.Role === 'Manager') && (
                                                            <>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem className="text-red-600">
                                                                    <Trash2 className="w-4 h-4 mr-2" /> Delete
                                                                </DropdownMenuItem>
                                                            </>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </TableUI>
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{selectedOrder ? 'Update Order Status' : 'Create New Order'}</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 pt-4">
                            {!selectedOrder && (
                                <FormField
                                    control={form.control}
                                    name="TableID"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Select Table</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select table" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                        {tables
                                                                .filter((table) => table.Status === 'free')
                                                                .map((table) => (
                                                                <SelectItem key={table.ID} value={table.ID}>Table {table.TableNumber} ({table.Capacity} seats)</SelectItem>
                                                            ))}
                                                    </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            )}
                            <FormField
                                control={form.control}
                                name="Status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Order Status</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select status" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {getAvailableStatuses(selectedOrder?.Status || 'pending').map((status) => (
                                                    <SelectItem key={status} value={status} className="capitalize">{status}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <DialogFooter className="pt-4">
                                <Button type="submit" className="w-full">
                                    {selectedOrder ? 'Update Status' : 'Create Order'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {/* Payment Dialog */}
            <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Receipt className="w-5 h-5" />
                            Process Payment
                        </DialogTitle>
                    </DialogHeader>
                    {selectedOrder && (
                        <div className="space-y-4">
                            <div className="p-4 bg-gray-50 rounded-lg space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">Order Number:</span>
                                    <span className="font-mono font-bold">{selectedOrder.OrderNumber}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">Table:</span>
                                    <span className="font-medium">
                                        {tables.find(t => t.ID === selectedOrder.TableID)?.TableNumber || 'N/A'}
                                    </span>
                                </div>
                                <div className="flex justify-between pt-2 border-t">
                                    <span className="font-semibold">Total Amount:</span>
                                    <span className="text-2xl font-bold text-green-600">
                                        ${selectedOrder.TotalAmount.toFixed(2)}
                                    </span>
                                </div>
                            </div>

                            <Form {...paymentForm}>
                                <form onSubmit={paymentForm.handleSubmit(handlePayment)} className="space-y-4">
                                    <FormField
                                        control={paymentForm.control}
                                        name="PaidAmount"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Payment Amount</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        type="number"
                                                        step="0.01"
                                                        placeholder="0.00"
                                                        {...field}
                                                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={paymentForm.control}
                                        name="PaymentMethod"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Payment Method</FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="cash">💵 Cash</SelectItem>
                                                        <SelectItem value="card">💳 Card</SelectItem>
                                                        <SelectItem value="upi">📱 UPI</SelectItem>
                                                        <SelectItem value="other">🔄 Other</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    
                                    {paymentForm.watch('PaidAmount') < selectedOrder.TotalAmount && (
                                        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                                            <p className="text-sm text-yellow-800">
                                                ⚠️ Partial payment: ${(selectedOrder.TotalAmount - paymentForm.watch('PaidAmount')).toFixed(2)} remaining
                                            </p>
                                        </div>
                                    )}
                                    
                                    {paymentForm.watch('PaidAmount') > selectedOrder.TotalAmount && (
                                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                            <p className="text-sm text-blue-800">
                                                💰 Change to return: ${(paymentForm.watch('PaidAmount') - selectedOrder.TotalAmount).toFixed(2)}
                                            </p>
                                        </div>
                                    )}

                                    <DialogFooter className="gap-2">
                                        <Button type="button" variant="outline" onClick={() => setIsPaymentDialogOpen(false)}>
                                            Cancel
                                        </Button>
                                        <Button type="submit" className="bg-green-600 hover:bg-green-700">
                                            <CreditCard className="w-4 h-4 mr-2" />
                                            Complete Payment
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </Form>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
