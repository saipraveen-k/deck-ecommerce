import { Request, Response } from 'express';
import { Prisma, ProductStatus } from '@prisma/client';
import prisma from '../lib/prisma';

const withDetails = {
    variants: { orderBy: { id: 'asc' as const } },
    images: { orderBy: { position: 'asc' as const } }
};
const lowestPrice = (p: { variants: { price: unknown }[] }) => Math.min(...p.variants.map((v) => Number(v.price)));

// Public: Get all products with filters
export const getProducts = async (req: Request, res: Response) => {
    try {
        const { category, gender, search, sort } = req.query;

        const where: Prisma.ProductWhereInput = { status: 'ACTIVE' };
        if (category) where.categoryId = Number(category) || 0;
        if (gender) where.gender = { equals: String(gender), mode: 'insensitive' };
        if (search) {
            where.OR = [
                { name: { contains: String(search), mode: 'insensitive' } },
                { description: { contains: String(search), mode: 'insensitive' } }
            ];
        }

        const products = await prisma.product.findMany({ where, include: withDetails, orderBy: { createdAt: 'desc' } });
        // Prices belong to the variants, so the database can't sort products by them
        if (sort === 'price_asc') products.sort((a, b) => lowestPrice(a) - lowestPrice(b));
        if (sort === 'price_desc') products.sort((a, b) => lowestPrice(b) - lowestPrice(a));

        res.json(products);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching products' });
    }
};

// Admin: every product, drafts included
export const getAdminProducts = async (_req: Request, res: Response) => {
    try {
        res.json(await prisma.product.findMany({ include: withDetails, orderBy: { createdAt: 'desc' } }));
    } catch (error) {
        res.status(500).json({ message: 'Error fetching products' });
    }
};

// Admin: paid sales and today's orders
export const getStats = async (_req: Request, res: Response) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const [paid, ordersToday] = await Promise.all([
            prisma.order.aggregate({ where: { paymentStatus: 'PAID' }, _sum: { totalAmount: true }, _count: true }),
            prisma.order.count({ where: { paymentStatus: 'PAID', createdAt: { gte: today } } })
        ]);
        res.json({ sales: Number(paid._sum.totalAmount ?? 0), paidOrders: paid._count, ordersToday });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching sales' });
    }
};

// Public: Get single product
export const getProductById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const product = await prisma.product.findFirst({
            where: { id: Number(id) || 0, status: 'ACTIVE' },
            include: withDetails
        });

        if (!product) return res.status(404).json({ message: 'Product not found' });
        res.json(product);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching product' });
    }
};

// Admin: Create Product
export const createProduct = async (req: Request, res: Response) => {
    try {
        const { name, description, categoryId, brand, gender, variants, images } = req.body;

        // Transaction to ensure atomicity
        const product = await prisma.$transaction(async (tx) => {
            const newProduct = await tx.product.create({
                data: {
                    name, description, categoryId: categoryId ? Number(categoryId) : null, brand, gender, status: 'DRAFT'
                }
            });

            // Create Variants
            if (variants && variants.length > 0) {
                await tx.productVariant.createMany({
                    data: variants.map((v: any) => ({
                        productId: newProduct.id,
                        size: v.size,
                        color: v.color,
                        sku: v.sku,
                        price: v.price,
                        mrp: v.mrp,
                        stock: v.stock,
                        status: 'ACTIVE'
                    }))
                });
            }

            // Create Images
            if (images && images.length > 0) {
                await tx.productImage.createMany({
                    data: images.map((img: any) => ({
                        productId: newProduct.id,
                        imageUrl: img.url,
                        position: img.position
                    }))
                });
            }

            // Fetch the product again with its relations to return a complete object
            const createdProductWithRelations = await tx.product.findUnique({
                where: { id: newProduct.id },
                include: {
                    variants: true,
                    images: true,
                },
            });

            return createdProductWithRelations;
        });

        res.status(201).json(product);
    } catch (error) {
        console.error(error);
        if ((error as { code?: string }).code === 'P2002') {
            return res.status(409).json({ message: 'One of these SKUs is already in use' });
        }
        res.status(500).json({ message: 'Error creating product' });
    }
}

// Admin: Update Stock (Real-time)
export const updateStock = async (req: Request, res: Response) => {
    try {
        const { variantId, stock } = req.body;
        if (!Number.isInteger(stock) || stock < 0) {
            return res.status(400).json({ message: 'Stock must be a whole number, 0 or more' });
        }

        const variant = await prisma.productVariant.update({
            where: { id: Number(variantId) },
            data: { stock: Number(stock) },
            include: { product: true }
        });

        // Tell every open product page straight away
        const socketIo = (req as any).io;
        if (socketIo) {
            socketIo.emit('stockUpdated', {
                variantId: variant.id,
                productId: variant.productId,
                newStock: variant.stock
            });
        }

        res.json({ message: 'Stock updated', variant });
    } catch (error) {
        res.status(500).json({ message: 'Error updating stock' });
    }
}

// Admin: Update Product Status
export const updateProductStatus = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        if (!(status in ProductStatus)) return res.status(400).json({ message: 'Unknown status' });

        const product = await prisma.product.update({
            where: { id: Number(id) },
            data: { status }
        });

        res.json(product);
    } catch (error) {
        res.status(500).json({ message: 'Error updating status' });
    }
}
