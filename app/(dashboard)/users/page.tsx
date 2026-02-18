'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import api from '@/lib/axios';
import { User } from '@/types';
import { toast } from 'sonner';
import {
    Plus,
    MoreHorizontal,
    Pencil,
    Trash2,
    KeyRound,
    ShieldAlert
} from 'lucide-react';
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

const userSchema = z.object({
    UserName: z.string().min(1, 'Username is required'),
    Email: z.string().email('Invalid email'),
    Phone: z.string().min(10, 'Phone must be at least 10 digits'),
    Role: z.enum(['Manager', 'Waiter', 'Chef', 'Cashier']),
    Password: z.string().min(6, 'Password must be at least 6 characters').optional().or(z.literal('')),
});

type UserFormValues = z.infer<typeof userSchema>;

export default function UsersPage() {
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [newPassword, setNewPassword] = useState('');

    const form = useForm<UserFormValues>({
        resolver: zodResolver(userSchema),
        defaultValues: {
            UserName: '',
            Email: '',
            Phone: '',
            Role: 'Waiter',
            Password: '',
        },
    });

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/users');
            setUsers(response.data.data || []);
        } catch {
            toast.error('Failed to fetch users');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (currentUser?.Role === 'Manager') {
            fetchUsers();
        }
    }, [currentUser]);

    const handleFormSubmit = async (values: UserFormValues) => {
        try {
            if (selectedUser) {
                // Remove empty password from update data
                const updateData = { ...values };
                if (!updateData.Password) {
                    delete updateData.Password;
                }
                await api.patch(`/users/${selectedUser.ID}`, updateData);
                toast.success('User updated successfully');
            } else {
                await api.post('/users', values);
                toast.success('User created successfully');
            }
            setIsDialogOpen(false);
            fetchUsers();
        } catch (error: unknown) {
            console.error('Submit error:', error);
            const errorMessage = axios.isAxiosError<{ message?: string }>(error)
                ? (error.response?.data?.message ?? 'Failed to save user')
                : 'Failed to save user';
            toast.error(errorMessage);
        }
    };

    const onDelete = async () => {
        if (!selectedUser) return;
        try {
            await api.delete(`/users/${selectedUser.ID}`);
            toast.success('User deleted successfully');
            setIsDeleteDialogOpen(false);
            fetchUsers();
        } catch {
            toast.error('Failed to delete user');
        }
    };

    const onUpdatePassword = async () => {
        if (!selectedUser || !newPassword) return;
        try {
            await api.post(`/users/updatePassword/${selectedUser.ID}`, { Password: newPassword });
            toast.success('Password updated successfully');
            setIsPasswordDialogOpen(false);
            setNewPassword('');
        } catch {
            toast.error('Failed to update password');
        }
    };

    const openCreateDialog = () => {
        setSelectedUser(null);
        form.reset({
            UserName: '',
            Email: '',
            Phone: '',
            Role: 'Waiter',
            Password: '',
        });
        setIsDialogOpen(true);
    };

    const openEditDialog = (user: User) => {
        setSelectedUser(user);
        form.reset({
            UserName: user.UserName,
            Email: user.Email,
            Phone: user.Phone,
            Role: user.Role,
            Password: '',
        });
        setIsDialogOpen(true);
    };

    if (currentUser?.Role !== 'Manager') {
        return (
            <div className="flex flex-col items-center justify-center h-full space-y-4">
                <ShieldAlert className="w-12 h-12 text-red-500" />
                <h2 className="text-xl font-bold">Access Denied</h2>
                <p className="text-gray-500">Only managers can access user management.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Users</h1>
                    <p className="text-muted-foreground text-sm">Manage staff accounts and permissions</p>
                </div>
                <Button onClick={openCreateDialog} className="flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Add User
                </Button>
            </div>

            <Card className="border-gray-200 shadow-sm overflow-hidden">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-gray-50/50">
                            <TableRow>
                                <TableHead>Username</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Phone</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead className="w-[100px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8">Loading users...</TableCell>
                                </TableRow>
                            ) : users.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8">No users found.</TableCell>
                                </TableRow>
                            ) : (
                                users.map((user) => (
                                    <TableRow key={user.ID}>
                                        <TableCell className="font-medium">{user.UserName}</TableCell>
                                        <TableCell>{user.Email}</TableCell>
                                        <TableCell>{user.Phone}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="capitalize bg-gray-50 font-normal">
                                                {user.Role}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="w-8 h-8 p-0">
                                                        <MoreHorizontal className="w-4 h-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                    <DropdownMenuItem onClick={() => openEditDialog(user)}>
                                                        <Pencil className="w-4 h-4 mr-2" /> Edit
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => { setSelectedUser(user); setIsPasswordDialogOpen(true); }}>
                                                        <KeyRound className="w-4 h-4 mr-2" /> Reset Password
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem
                                                        onClick={() => { setSelectedUser(user); setIsDeleteDialogOpen(true); }}
                                                        className="text-red-600"
                                                    >
                                                        <Trash2 className="w-4 h-4 mr-2" /> Delete
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Create/Edit Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{selectedUser ? 'Edit User' : 'Create User'}</DialogTitle>
                        <DialogDescription>
                            Enter the staff member&apos;s details here. Click save when you&apos;re done.
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 pt-4">
                            <FormField
                                control={form.control}
                                name="UserName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Username</FormLabel>
                                        <FormControl>
                                            <Input placeholder="virat_kohli" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="Email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email</FormLabel>
                                        <FormControl>
                                            <Input placeholder="virat.kohli@example.com" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="Phone"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Phone</FormLabel>
                                        <FormControl>
                                            <Input placeholder="9876543210" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="Role"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Role</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select a role" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="Manager">Manager</SelectItem>
                                                <SelectItem value="Waiter">Waiter</SelectItem>
                                                <SelectItem value="Chef">Chef</SelectItem>
                                                <SelectItem value="Cashier">Cashier</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            {!selectedUser && (
                                <FormField
                                    control={form.control}
                                    name="Password"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Password</FormLabel>
                                            <FormControl>
                                                <Input type="password" placeholder="••••••••" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            )}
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
                            This action cannot be undone. This will permanently delete the account for
                            <span className="font-semibold text-gray-900 ml-1">@{selectedUser?.UserName}</span>.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => setIsDeleteDialogOpen(false)}>Cancel</Button>
                        <Button variant="destructive" onClick={onDelete}>Delete Account</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Password Reset Dialog */}
            <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Reset Password</DialogTitle>
                        <DialogDescription>
                            Enter a new password for <span className="font-semibold text-gray-900">@{selectedUser?.UserName}</span>.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <FormLabel>New Password</FormLabel>
                            <Input
                                type="password"
                                placeholder="••••••••"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsPasswordDialogOpen(false)}>Cancel</Button>
                        <Button onClick={onUpdatePassword}>Reset Password</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
