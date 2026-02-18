'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/axios';
import { Table } from '@/types';
import { toast } from 'sonner';
import { Plus, MoreHorizontal, Pencil, Trash2, LayoutGrid } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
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

const tableSchema = z.object({
    TableNumber: z.string().min(1, 'Table number is required'),
    Capacity: z.number().min(1, 'Capacity must be at least 1'),
    Status: z.enum(['free', 'occupied']),
});

type TableFormValues = z.infer<typeof tableSchema>;

export default function TablesPage() {
    const { user } = useAuth();
    const [tables, setTables] = useState<Table[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [selectedTable, setSelectedTable] = useState<Table | null>(null);

    const form = useForm<TableFormValues>({
        resolver: zodResolver(tableSchema),
        defaultValues: {
            TableNumber: '',
            Capacity: 2,
            Status: 'free',
        },
    });

    const fetchTables = async () => {
        setLoading(true);
        try {
            const response = await api.get('/tables');
            setTables(response.data.data || []);
        } catch {
            toast.error('Failed to fetch tables');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTables();
    }, []);

    const handleFormSubmit = async (values: TableFormValues) => {
        try {
            if (selectedTable) {
                await api.patch(`/tables/${selectedTable.ID}`, values);
                toast.success('Table updated successfully');
            } else {
                await api.post('/tables', values);
                toast.success('Table created successfully');
            }
            setIsDialogOpen(false);
            fetchTables();
        } catch {
            toast.error('Failed to save table');
        }
    };

    const onDelete = async () => {
        if (!selectedTable) return;
        try {
            await api.delete(`/tables/${selectedTable.ID}`);
            toast.success('Table deleted successfully');
            setIsDeleteDialogOpen(false);
            fetchTables();
        } catch {
            toast.error('Failed to delete table');
        }
    };

    const openCreateDialog = () => {
        setSelectedTable(null);
        form.reset({
            TableNumber: '',
            Capacity: 2,
            Status: 'free',
        });
        setIsDialogOpen(true);
    };

    const openEditDialog = (table: Table) => {
        setSelectedTable(table);
        form.reset({
            TableNumber: table.TableNumber,
            Capacity: table.Capacity,
            Status: table.Status,
        });
        setIsDialogOpen(true);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Tables</h1>
                    <p className="text-muted-foreground text-sm">Manage restaurant floor and table status</p>
                </div>
                {user?.Role === 'Manager' && (
                    <Button onClick={openCreateDialog} className="flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        Add Table
                    </Button>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {loading ? (
                    <p>Loading tables...</p>
                ) : tables.map((table) => (
                    <Card key={table.ID} className="border-gray-200 shadow-sm hover:border-gray-300 transition-colors">
                        <CardContent className="p-6">
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-2 bg-gray-50 rounded-lg">
                                    <LayoutGrid className="w-5 h-5 text-gray-500" />
                                </div>
                                <Badge variant={table.Status === 'free' ? 'secondary' : 'default'} className="capitalize">
                                    {table.Status}
                                </Badge>
                            </div>
                            <div className="space-y-1">
                                <h3 className="font-bold text-lg">Table {table.TableNumber}</h3>
                                <p className="text-sm text-muted-foreground">{table.Capacity} Seats</p>
                            </div>
                            <div className="mt-6 flex justify-between items-center">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full mr-2"
                                    onClick={() => openEditDialog(table)}
                                    disabled={user?.Role !== 'Manager' && user?.Role !== 'Cashier'}
                                >
                                    Update Status
                                </Button>
                                {user?.Role === 'Manager' && (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="sm" className="w-10 p-0">
                                                <MoreHorizontal className="w-4 h-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onClick={() => openEditDialog(table)}>
                                                <Pencil className="w-4 h-4 mr-2" /> Edit
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={() => { setSelectedTable(table); setIsDeleteDialogOpen(true); }}
                                                className="text-red-600"
                                            >
                                                <Trash2 className="w-4 h-4 mr-2" /> Delete
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{selectedTable ? 'Edit Table' : 'Create Table'}</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 pt-4">
                            <FormField
                                control={form.control}
                                name="TableNumber"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Table Number</FormLabel>
                                        <FormControl>
                                            <Input placeholder="T-01" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="Capacity"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Capacity</FormLabel>
                                        <FormControl>
                                            <Input 
                                                type="number" 
                                                {...field}
                                                onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="Status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Status</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select status" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="free">Free</SelectItem>
                                                <SelectItem value="occupied">Occupied</SelectItem>
                                            </SelectContent>
                                        </Select>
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
                            This action cannot be undone. This will permanently delete
                            <span className="font-semibold text-gray-900 ml-1">Table {selectedTable?.TableNumber}</span>.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => setIsDeleteDialogOpen(false)}>Cancel</Button>
                        <Button variant="destructive" onClick={onDelete}>Delete Table</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
