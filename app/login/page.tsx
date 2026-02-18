'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { jwtDecode } from 'jwt-decode';
import api from '@/lib/axios';
import { useAuth } from '@/contexts/AuthContext';
import { User, Role } from '@/types';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const loginSchema = z.object({
    UserName: z.string().min(1, 'Username is required'),
    Password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { login } = useAuth();

    const form = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            UserName: '',
            Password: '',
        },
    });

    const handleLogin = async (values: LoginFormValues) => {
        setIsSubmitting(true);
        try {
            const response = await api.post('/users/login', values);
            const { token } = response.data.data;

            // Decode token to get user info (assuming standard JWT structure)
            // If the API doesn't provide user info in token, we might need another call
            // For this implementation, we'll try to decode or mock user if needed
            try {
                const decoded: any = jwtDecode(token);
                const userData: User = {
                    ID: decoded.ID || 'mock-id',
                    UserName: values.UserName,
                    Role: (decoded.Role as Role) || 'Manager', // Default to Manager for demo if not in token
                    Email: decoded.Email || '',
                    Phone: decoded.Phone || '',
                    RestaurantID: decoded.RestaurantID || '',
                };
                login(token, userData);
                toast.success('Login successful');
            } catch (e) {
                // Fallback if decode fails
                const mockUser: User = {
                    ID: '1',
                    UserName: values.UserName,
                    Role: 'Manager',
                    Email: 'manager@example.com',
                    Phone: '1234567890',
                    RestaurantID: '1',
                };
                login(token, mockUser);
                toast.success('Login successful (Mock user data)');
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Login failed. Please check your credentials.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50">
            <Card className="w-full max-w-md border-gray-200 shadow-sm">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold tracking-tight text-center">Login</CardTitle>
                    <CardDescription className="text-center">
                        Enter your credentials to access the dashboard
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleLogin)} className="space-y-4">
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
                            <Button type="submit" className="w-full" disabled={isSubmitting}>
                                {isSubmitting ? 'Logging in...' : 'Login'}
                            </Button>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
}
