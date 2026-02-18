'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import api from '@/lib/axios';
import { OrderItem, MenuItem, Order } from '@/types';
import { toast } from 'sonner';
import { Plus, MoreHorizontal, Pencil, Trash2, ArrowLeft, Receipt } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
    Table,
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
import { Input } from '@/components/ui/input';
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
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import InvoiceModal from '@/components/InvoiceModal';

const itemSchema = z.object({
    MenuItemID: z.string().min(1, 'Menu item is required'),
    Quantity: z.number().min(1, 'Quantity must be at least 1'),
});

type ItemFormValues = z.infer<typeof itemSchema>;

function OrderItemsContent() {
    const { user } = useAuth();
    const searchParams = useSearchParams();
    const orderId = searchParams.get('orderId');

    const [items, setItems] = useState<OrderItem[]>([]);
    const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
    const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<OrderItem | null>(null);
    const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

    const form = useForm<ItemFormValues>({
        resolver: zodResolver(itemSchema),
        defaultValues: {
            MenuItemID: '',
            Quantity: 1,
        },
    });

    const fetchData = async () => {
        if (!orderId) return;
        setLoading(true);
        try {
            const [itemsRes, menuRes, orderRes] = await Promise.all([
                api.get(`/order-items?orderId=${orderId}`), // Example endpoint, structure might vary
                api.get('/menu-items'),
                api.get(`/orders/${orderId}`),
            ]);
            setItems(itemsRes.data.data || []);
            setMenuItems(menuRes.data.data || []);
            setCurrentOrder(orderRes.data.data);

            // Auto-calculate and update order total
            const orderItems = itemsRes.data.data || [];
            const calculatedTotal = orderItems.reduce((sum: number, item: OrderItem) => 
                sum + item.SubTotal, 0
            );
            
            // Update order total if different
            if (orderRes.data.data && calculatedTotal !== orderRes.data.data.TotalAmount) {
                try {
                    await api.patch(`/orders/${orderId}`, { TotalAmount: calculatedTotal });
                } catch (error) {
                    console.error('Failed to update order total:', error);
                }
            }
        } catch {
            toast.error('Failed to fetch order items');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [orderId]);

    const handleFormSubmit = async (values: ItemFormValues) => {
        try {
            if (selectedItem) {
                await api.patch(`/order-items/${selectedItem.ID}`, values);
                toast.success('Item updated');
            } else {
                await api.post('/order-items', { ...values, OrderID: orderId });
                toast.success('Item added to order');
            }
            setIsDialogOpen(false);
            fetchData();
        } catch {
            toast.error('Failed to save order item');
        }
    };

    const onDelete = async (id: string) => {
        try {
            await api.delete(`/order-items/${id}`);
            toast.success('Item removed from order');
            fetchData();
        } catch {
            toast.error('Failed to remove item');
        }
    };

    const openCreateDialog = () => {
        setSelectedItem(null);
        form.reset({
            MenuItemID: menuItems[0]?.ID || '',
            Quantity: 1,
        });
        setIsDialogOpen(true);
    };

    if (!orderId) {
        return (
            <div className="flex flex-col items-center justify-center h-full space-y-4">
                <h2 className="text-xl font-bold">No Order Selected</h2>
                <Button asChild>
                    <Link href="/orders">Go to Orders</Link>
                </Button>
            </div>
        );
    }

    const canEdit = user?.Role === 'Manager' || user?.Role === 'Waiter';

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="sm" asChild>
                        <Link href="/orders">
                            <ArrowLeft className="w-4 h-4 mr-2" />
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Order Items <span className="text-muted-foreground font-normal ml-2">#{currentOrder?.OrderNumber}</span>
                        </h1>
                        <p className="text-muted-foreground text-sm">Managing items for this order</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {items.length > 0 && (
                        <Button 
                            onClick={() => setIsInvoiceOpen(true)} 
                            variant="outline" 
                            className="flex items-center gap-2"
                        >
                            <Receipt className="w-4 h-4" />
                            Invoice
                        </Button>
                    )}
                    {canEdit && currentOrder?.Status === 'pending' && (
                        <Button onClick={openCreateDialog} className="flex items-center gap-2">
                            <Plus className="w-4 h-4" />
                            Add Item
                        </Button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 border-gray-200 shadow-sm overflow-hidden h-fit">
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-gray-50/50">
                                <TableRow>
                                    <TableHead>Item</TableHead>
                                    <TableHead>Price</TableHead>
                                    <TableHead>Qty</TableHead>
                                    <TableHead>Subtotal</TableHead>
                                    <TableHead className="w-[80px]"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-8">Loading items...</TableCell>
                                    </TableRow>
                                ) : items.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-8">No items in this order.</TableCell>
                                    </TableRow>
                                ) : (
                                    items.map((item) => {
                                        const menuItem = menuItems.find(m => m.ID === item.MenuItemID);
                                        return (
                                            <TableRow key={item.ID}>
                                                <TableCell className="font-medium">{menuItem?.Name || 'Unknown Item'}</TableCell>
                                                <TableCell>${(menuItem?.Price || 0).toFixed(2)}</TableCell>
                                                <TableCell>{item.Quantity}</TableCell>
                                                <TableCell className="font-semibold">${item.SubTotal.toFixed(2)}</TableCell>
                                                <TableCell>
                                                    {canEdit && currentOrder?.Status === 'pending' && (
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" className="w-8 h-8 p-0">
                                                                    <MoreHorizontal className="w-4 h-4" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuItem onClick={() => { setSelectedItem(item); form.reset({ MenuItemID: item.MenuItemID, Quantity: item.Quantity }); setIsDialogOpen(true); }}>
                                                                    <Pencil className="w-4 h-4 mr-2" /> Edit
                                                                </DropdownMenuItem>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem className="text-red-600" onClick={() => onDelete(item.ID)}>
                                                                    <Trash2 className="w-4 h-4 mr-2" /> Remove
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <Card className="border-gray-200 shadow-sm h-fit">
                    <div className="p-6 space-y-4">
                        <h3 className="font-bold border-b pb-2">Order Summary</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Order Number</span>
                                <span className="font-mono font-bold">{currentOrder?.OrderNumber}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Table</span>
                                <span className="font-medium">{currentOrder?.TableNumber || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Status</span>
                                <span className="capitalize font-medium">{currentOrder?.Status}</span>
                            </div>

                            <div className="border-t pt-3 space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Items Count</span>
                                    <span className="font-medium">{items.length} item{items.length !== 1 ? 's' : ''}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span className="font-medium">
                                        ${items.reduce((sum, item) => sum + item.SubTotal, 0).toFixed(2)}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Tax (0%)</span>
                                    <span className="font-medium">$0.00</span>
                                </div>
                            </div>

                            <div className="flex justify-between text-lg font-bold pt-3 border-t-2">
                                <span>Total Amount</span>
                                <span className="text-green-600">${currentOrder?.TotalAmount.toFixed(2)}</span>
                            </div>

                            {currentOrder?.PaidAmount && currentOrder.PaidAmount > 0 && (
                                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-green-700">Paid</span>
                                        <span className="font-bold text-green-700">
                                            ${currentOrder.PaidAmount.toFixed(2)}
                                        </span>
                                    </div>
                                    {currentOrder.PaidAmount < currentOrder.TotalAmount && (
                                        <div className="flex justify-between text-sm mt-1">
                                            <span className="text-orange-700">Remaining</span>
                                            <span className="font-bold text-orange-700">
                                                ${(currentOrder.TotalAmount - currentOrder.PaidAmount).toFixed(2)}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        {currentOrder?.Status === 'pending' && canEdit && (
                            <Button className="w-full mt-4" onClick={() => {
                                api.patch(`/orders/${orderId}`, { Status: 'preparing' })
                                    .then(() => {
                                        toast.success('Order sent to kitchen');
                                        fetchData();
                                    })
                                    .catch(() => toast.error('Failed to update order'));
                            }}>
                                🍳 Send to Kitchen
                            </Button>
                        )}
                    </div>
                </Card>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{selectedItem ? 'Update Quantity' : 'Add Item to Order'}</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 pt-4">
                            <FormField
                                control={form.control}
                                name="MenuItemID"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Select Menu Item</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value} disabled={!!selectedItem}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select item" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {menuItems.map((menuItem) => (
                                                    <SelectItem key={menuItem.ID} value={menuItem.ID}>
                                                        {menuItem.Name} (${menuItem.Price.toFixed(2)})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="Quantity"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Quantity</FormLabel>
                                        <FormControl>
                                            <Input 
                                                type="number" 
                                                min="1" 
                                                {...field}
                                                onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <DialogFooter className="pt-4">
                                <Button type="submit" className="w-full">
                                    {selectedItem ? 'Update Item' : 'Add to Order'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {/* Invoice Modal */}
            <InvoiceModal
                open={isInvoiceOpen}
                onOpenChange={setIsInvoiceOpen}
                order={currentOrder}
                orderItems={items}
            />
        </div>
    );
}

export default function OrderItemsPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <OrderItemsContent />
        </Suspense>
    );
}
