'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/axios';
import { MenuCategory } from '@/types';
import { toast } from 'sonner';
import { Plus, MoreHorizontal, Pencil, Trash2, ListTree } from 'lucide-react';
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
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent } from '@/components/ui/card';

const categorySchema = z.object({
    Name: z.string().min(1, 'Name is required'),
    Description: z.string().optional(),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

export default function MenuCategoriesPage() {
    const { user } = useAuth();
    const [categories, setCategories] = useState<MenuCategory[ ]>([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<MenuCategory | null>(null);

    const form = useForm<CategoryFormValues>({
        resolver: zodResolver(categorySchema),
        defaultValues: {
            Name: '',
            Description: '',
        },
    });

    const fetchCategories = async () => {
        setLoading(true);
        try {
            const response = await api.get('/menu-categories');
            setCategories(response.data.data || []);
        } catch {
            toast.error('Failed to fetch categories');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    const handleFormSubmit = async (values: CategoryFormValues) => {
        try {
            if (selectedCategory) {
                await api.patch(`/menu-categories/${selectedCategory.ID}`, values);
                toast.success('Category updated successfully');
            } else {
                await api.post('/menu-categories', values);
                toast.success('Category created successfully');
            }
            setIsDialogOpen(false);
            fetchCategories();
        } catch {
            toast.error('Failed to save category');
        }
    };

    const onDelete = async () => {
        if (!selectedCategory) return;
        try {
            await api.delete(`/menu-categories/${selectedCategory.ID}`);
            toast.success('Category deleted successfully');
            setIsDeleteDialogOpen(false);
            fetchCategories();
        } catch {
            toast.error('Failed to delete category');
        }
    };

    const openCreateDialog = () => {
        setSelectedCategory(null);
        form.reset({
            Name: '',
            Description: '',
        });
        setIsDialogOpen(true);
    };

    const openEditDialog = (category: MenuCategory) => {
        setSelectedCategory(category);
        form.reset({
            Name: category.Name,
            Description: category.Description,
        });
        setIsDialogOpen(true);
    };

    const canManage = user?.Role === 'Manager';

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Menu Categories</h1>
                    <p className="text-muted-foreground text-sm">Organize your menu items into logical groups</p>
                </div>
                {canManage && (
                    <Button onClick={openCreateDialog} className="flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        Add Category
                    </Button>
                )}
            </div>

            <Card className="border-gray-200 shadow-sm overflow-hidden">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-gray-50/50">
                            <TableRow>
                                <TableHead className="w-[80px]"></TableHead>
                                <TableHead>Category Name</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead className="w-[100px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center py-8">Loading categories...</TableCell>
                                </TableRow>
                            ) : categories.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center py-8">No categories found.</TableCell>
                                </TableRow>
                            ) : (
                                categories.map((category) => (
                                    <TableRow key={category.ID}>
                                        <TableCell>
                                            <div className="p-2 bg-gray-100 rounded-lg w-fit">
                                                <ListTree className="w-4 h-4 text-gray-500" />
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-medium">{category.Name}</TableCell>
                                        <TableCell className="text-muted-foreground">{category.Description || 'No description'}</TableCell>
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
                                                        <DropdownMenuItem onClick={() => openEditDialog(category)}>
                                                            <Pencil className="w-4 h-4 mr-2" /> Edit
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={() => { setSelectedCategory(category); setIsDeleteDialogOpen(true); }}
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
                        <DialogTitle>{selectedCategory ? 'Edit Category' : 'Create Category'}</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 pt-4">
                            <FormField
                                control={form.control}
                                name="Name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Category Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Kohli's Favorites" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="Description"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Description</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Champion's choice dishes" {...field} />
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
                            This will permanently delete the category
                            <span className="font-semibold text-gray-900 ml-1">{selectedCategory?.Name}</span>.
                            Items in this category may need to be reassigned.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => setIsDeleteDialogOpen(false)}>Cancel</Button>
                        <Button variant="destructive" onClick={onDelete}>Delete Category</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
