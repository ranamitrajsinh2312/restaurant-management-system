'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/axios';
import { MenuItem, MenuCategory } from '@/types';
import { toast } from 'sonner';
import { Plus, MoreHorizontal, Pencil, Trash2, Pizza } from 'lucide-react';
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
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Dialog,
    DialogContent,
    DialogDescription,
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
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

const itemSchema = z.object({
    Name: z.string().min(1, 'Name is required'),
    Price: z.number().min(0.01, 'Price must be greater than 0'),
    CategoryID: z.string().min(1, 'Category is required'),
    ImageURL: z.string().url('Must be a valid URL').optional().or(z.literal('')),
    Description: z.string().optional(),
});

type ItemFormValues = z.infer<typeof itemSchema>;

export default function MenuItemsPage() {
    const { user } = useAuth();
    const [items, setItems] = useState<MenuItem[]>([]);
    const [categories, setCategories] = useState<MenuCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

    const form = useForm<ItemFormValues>({
        resolver: zodResolver(itemSchema),
        defaultValues: {
            Name: '',
            Price: 0,
            CategoryID: '',
            ImageURL: '',
            Description: '',
        },
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [itemsRes, catsRes] = await Promise.all([
                api.get('/menu-items'),
                api.get('/menu-categories'),
            ]);
            setItems(itemsRes.data.data || []);
            setCategories(catsRes.data.data || []);
        } catch {
            toast.error('Failed to fetch menu items');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleFormSubmit = async (values: ItemFormValues) => {
        try {
            if (selectedItem) {
                await api.patch(`/menu-items/${selectedItem.ID}`, values);
                toast.success('Item updated successfully');
            } else {
                await api.post('/menu-items', values);
                toast.success('Item created successfully');
            }
            setIsDialogOpen(false);
            fetchData();
        } catch {
            toast.error('Failed to save menu item');
        }
    };

    const onDelete = async () => {
        if (!selectedItem) return;
        try {
            await api.delete(`/menu-items/${selectedItem.ID}`);
            toast.success('Item deleted successfully');
            setIsDeleteDialogOpen(false);
            fetchData();
        } catch {
            toast.error('Failed to delete menu item');
        }
    };

    const openCreateDialog = () => {
        setSelectedItem(null);
        form.reset({
            Name: '',
            Price: 0,
            CategoryID: categories[0]?.ID || '',
            ImageURL: '',
            Description: '',
        });
        setIsDialogOpen(true);
    };

    const openEditDialog = (item: MenuItem) => {
        setSelectedItem(item);
        form.reset({
            Name: item.Name,
            Price: item.Price,
            CategoryID: item.CategoryID,
            ImageURL: item.ImageURL || '',
            Description: item.Description || '',
        });
        setIsDialogOpen(true);
    };

    const canManage = user?.Role === 'Manager';

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Menu Items</h1>
                    <p className="text-muted-foreground text-sm">Manage your restaurant&apos;s food and beverage offerings</p>
                </div>
                {canManage && (
                    <Button onClick={openCreateDialog} className="flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        Add Item
                    </Button>
                )}
            </div>

            <Card className="border-gray-200 shadow-sm overflow-hidden">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-gray-50/50">
                            <TableRow>
                                <TableHead className="w-[80px]"></TableHead>
                                <TableHead>Item Name</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead>Price</TableHead>
                                <TableHead className="w-[100px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8">Loading menu items...</TableCell>
                                </TableRow>
                            ) : items.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8">No items found.</TableCell>
                                </TableRow>
                            ) : (
                                items.map((item) => (
                                    <TableRow key={item.ID}>
                                        <TableCell>
                                            {item.ImageURL ? (
                                                <img 
                                                    src={item.ImageURL} 
                                                    alt={item.Name}
                                                    className="w-12 h-12 object-cover rounded-lg"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = 'none';
                                                        e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                                    }}
                                                />
                                            ) : null}
                                            <div className={`p-2 bg-gray-100 rounded-lg w-fit ${item.ImageURL ? 'hidden' : ''}`}>
                                                <Pizza className="w-4 h-4 text-gray-500" />
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-medium">{item.Name}</div>
                                            {item.Description && (
                                                <div className="text-sm text-gray-500 mt-1 max-w-xs truncate">
                                                    {item.Description}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="font-normal bg-gray-50">
                                                {categories.find(c => c.ID === item.CategoryID)?.Name || 'Unknown'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="font-semibold">${item.Price.toFixed(2)}</TableCell>
                                        <TableCell>
                                            {canManage && (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="w-8 h-8 p-0">
                                                            <MoreHorizontal className="w-4 h-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                        <DropdownMenuItem onClick={() => openEditDialog(item)}>
                                                            <Pencil className="w-4 h-4 mr-2" /> Edit
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={() => { setSelectedItem(item); setIsDeleteDialogOpen(true); }}
                                                            className="text-red-600"
                                                        >
                                                            <Trash2 className="w-4 h-4 mr-2" /> Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{selectedItem ? 'Edit Item' : 'Create Item'}</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 pt-4">
                            <FormField
                                control={form.control}
                                name="Name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Item Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Kohli's Special Biryani" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="CategoryID"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Category</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select category" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {categories.map((cat) => (
                                                    <SelectItem key={cat.ID} value={cat.ID}>{cat.Name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="Description"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Description (Optional)</FormLabel>
                                        <FormControl>
                                            <Input placeholder="A champion's favorite dish with aromatic spices..." {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="ImageURL"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Image URL (Optional)</FormLabel>
                                        <FormControl>
                                            <Input placeholder="https://example.com/image.jpg" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="Price"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Price ($)</FormLabel>
                                        <FormControl>
                                            <Input 
                                                type="number" 
                                                step="0.01" 
                                                {...field}
                                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <DialogFooter className="pt-4">
                                <Button type="submit" className="w-full">Save Changes</Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation */}
            <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Are you sure?</DialogTitle>
                        <DialogDescription>
                            This action will permanently delete
                            <span className="font-semibold text-gray-900 ml-1">{selectedItem?.Name}</span> from the menu.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => setIsDeleteDialogOpen(false)}>Cancel</Button>
                        <Button variant="destructive" onClick={onDelete}>Delete Item</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
