// Fills an empty shop with sample products, and creates an admin when
// ADMIN_EMAIL and ADMIN_PASSWORD are set. Safe to run again: it never overwrites.
import 'dotenv/config';
import prisma from './lib/prisma';
import { hashPassword } from './utils/security';

type Sample = {
    slug: string; name: string; gender: string; color: string; price: number; mrp: number; sizes: string[]; description: string;
};

const ADULT = ['S', 'M', 'L', 'XL'];
const WAIST = ['28', '30', '32', '34', '36'];
const KIDS = ['2-3Y', '4-5Y', '6-7Y', '8-9Y'];

const samples: Sample[] = [
    { slug: 'oxford-shirt', name: 'Harbour Oxford Shirt', gender: 'Men', color: 'White', price: 1899, mrp: 2299, sizes: ADULT, description: 'A button-down in brushed cotton oxford with a single chest pocket. Cut straight through the body, so it works tucked in or left out.' },
    { slug: 'pleated-trouser', name: 'Single-Pleat Trouser', gender: 'Men', color: 'Navy', price: 2499, mrp: 2499, sizes: WAIST, description: 'One pleat for room at the hip and a clean taper to the ankle. Cotton twill with a little stretch, side pockets and a hook closure.' },
    { slug: 'chore-jacket', name: 'Canvas Chore Jacket', gender: 'Men', color: 'Marigold', price: 3799, mrp: 4499, sizes: ADULT, description: 'Three patch pockets, a flat collar and a boxy cut that layers over a shirt. Heavy cotton canvas that softens as you wear it.' },
    { slug: 'wide-trouser', name: 'Wide-Leg Linen Trouser', gender: 'Women', color: 'White', price: 2699, mrp: 2699, sizes: ADULT, description: 'High waist, full leg and a front crease that holds. Mid-weight linen blend with deep side pockets.' },
    { slug: 'shirt-dress', name: 'Belted Shirt Dress', gender: 'Women', color: 'Sky', price: 3299, mrp: 3999, sizes: ADULT, description: 'A short-sleeved shirt that keeps going to the knee. Buttons all the way down, with a belt made from the same cotton poplin.' },
    { slug: 'striped-knit', name: 'Striped Cotton Knit', gender: 'Women', color: 'Navy stripe', price: 2199, mrp: 2199, sizes: ADULT, description: 'A fine-gauge crew neck with ribbed cuffs and hem. Light enough for an air-conditioned office in May.' },
    { slug: 'kids-tee', name: 'Everyday Tee', gender: 'Kids', color: 'Marigold', price: 599, mrp: 799, sizes: KIDS, description: 'Soft cotton jersey with a wide neck that goes on without a fight. Pre-washed, so it stays the size you bought.' },
    { slug: 'kids-shorts', name: 'Pull-On Shorts', gender: 'Kids', color: 'Navy', price: 749, mrp: 749, sizes: KIDS, description: 'Cotton twill shorts with an elastic waist, real pockets and double-stitched seams.' },
];

async function main() {
    if ((await prisma.product.count()) === 0) {
        for (const s of samples) {
            await prisma.product.create({
                data: {
                    name: s.name, description: s.description, gender: s.gender, brand: 'Deck', status: 'ACTIVE',
                    images: { create: { imageUrl: `/products/${s.slug}.svg` } },
                    variants: {
                        create: s.sizes.map((size, i) => ({
                            size, color: s.color, sku: `${s.slug}-${size}`.toUpperCase(), price: s.price, mrp: s.mrp,
                            stock: [12, 20, 3, 0][i % 4]
                        }))
                    }
                }
            });
        }
        console.log(`Added ${samples.length} sample products`);
    } else {
        console.log('The shop already has products, so none were added');
    }

    const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
    if (!email || !password) return console.log('No admin created: set ADMIN_EMAIL and ADMIN_PASSWORD to add one');
    if (password.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters');
    if (await prisma.user.findUnique({ where: { email } })) return console.log('There is already an account with ADMIN_EMAIL');
    await prisma.user.create({ data: { name: 'Admin', email, passwordHash: await hashPassword(password), role: 'ADMIN' } });
    console.log('Admin created');
}

main()
    .catch((error) => { console.error(error); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
