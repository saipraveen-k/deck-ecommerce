import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

export const getCart = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.userId;
        const cart = await prisma.cart.findUnique({
            where: { userId },
            include: {
                items: {
                    orderBy: { id: 'asc' },
                    include: {
                        variant: {
                            include: {
                                product: { include: { images: { orderBy: { position: 'asc' } } } }
                            }
                        }
                    }
                }
            }
        });

        if (!cart) return res.json({ items: [] });
        res.json(cart);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching cart' });
    }
};

export const addToCart = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.userId;
        const { variantId, quantity } = req.body;
        if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
            return res.status(400).json({ message: 'Quantity must be a whole number above 0' });
        }

        const variant = await prisma.productVariant.findFirst({
            where: { id: Number(variantId) || 0, status: 'ACTIVE', product: { status: 'ACTIVE' } }
        });
        if (!variant) return res.status(404).json({ message: 'This item is no longer available' });

        const cart = await prisma.cart.upsert({ where: { userId }, create: { userId }, update: {} });

        const existingItem = await prisma.cartItem.findFirst({
            where: { cartId: cart.id, variantId: Number(variantId) }
        });

        if ((existingItem?.quantity ?? 0) + Number(quantity) > variant.stock) {
            return res.status(409).json({ message: `Only ${variant.stock} left in this size` });
        }

        if (existingItem) {
            await prisma.cartItem.update({
                where: { id: existingItem.id },
                data: { quantity: existingItem.quantity + Number(quantity) }
            });
        } else {
            await prisma.cartItem.create({
                data: {
                    cartId: cart.id,
                    variantId: Number(variantId),
                    quantity: Number(quantity)
                }
            });
        }

        res.json({ message: 'Item added to cart' });
    } catch (error) {
        res.status(500).json({ message: 'Error adding to cart' });
    }
};

export const updateCartItem = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.userId;
        const { itemId, quantity } = req.body;
        if (!Number.isInteger(Number(quantity))) {
            return res.status(400).json({ message: 'Quantity must be a whole number' });
        }

        const cart = await prisma.cart.findUnique({ where: { userId } });
        if (!cart) return res.status(404).json({ message: 'Cart not found' });

        // Ensure item belongs to user's cart
        const item = await prisma.cartItem.findUnique({ where: { id: Number(itemId) } });
        if (!item || item.cartId !== cart.id) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        if (quantity <= 0) {
            await prisma.cartItem.delete({ where: { id: Number(itemId) } });
        } else {
            await prisma.cartItem.update({ where: { id: Number(itemId) }, data: { quantity: Number(quantity) } });
        }

        res.json({ message: 'Cart updated' });
    } catch (error) {
        res.status(500).json({ message: 'Error updating cart' });
    }
};

export const removeCartItem = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.userId;
        const { itemId } = req.params;

        const cart = await prisma.cart.findUnique({ where: { userId } });
        if (!cart) return res.status(404).json({ message: 'Cart not found' });

        const item = await prisma.cartItem.findUnique({ where: { id: Number(itemId) } });
        if (!item || item.cartId !== cart.id) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        await prisma.cartItem.delete({ where: { id: Number(itemId) } });
        res.json({ message: 'Item removed' });
    } catch (error) {
        res.status(500).json({ message: 'Error removing item' });
    }
}
