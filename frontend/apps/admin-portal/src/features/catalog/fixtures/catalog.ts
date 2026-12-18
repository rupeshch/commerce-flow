import headphones from '../../../assets/headphones.jpg'
import backpack from '../../../assets/backpack.jpg'
import bottle from '../../../assets/bottle.jpg'
import sneakers from '../../../assets/sneakers.jpg'
import speaker from '../../../assets/speaker.jpg'
import mug from '../../../assets/mug.jpg'

// Illustrative catalog only. Prices are in whole INR for the first variant.
export const products =
  import.meta.env.DEV && import.meta.env.CF_FIXTURES
    ? ([
        {
          id: 1,
          name: 'Studio wireless headphones',
          image: headphones,
          category: 'Electronics',
          skus: ['CF-AUD-001-BLK', 'CF-AUD-001-STN'],
          price: 3999,
          status: 'Active',
        },
        {
          id: 2,
          name: 'Everyday commuter backpack',
          image: backpack,
          category: 'Bags & travel',
          skus: ['CF-BAG-002-SND', 'CF-BAG-002-OLV'],
          price: 2499,
          status: 'Active',
        },
        {
          id: 3,
          name: 'Trail insulated bottle',
          image: bottle,
          category: 'Home & living',
          skus: ['CF-HOM-003-SGE', 'CF-HOM-003-SLT'],
          price: 1299,
          status: 'Active',
        },
        {
          id: 4,
          name: 'Cloud everyday sneakers',
          image: sneakers,
          category: 'Footwear',
          skus: ['CF-FTW-004-07', 'CF-FTW-004-08'],
          price: 2999,
          status: 'Active',
        },
        {
          id: 5,
          name: 'Pocket portable speaker',
          image: speaker,
          category: 'Electronics',
          skus: ['CF-AUD-005-GRY'],
          price: 1899,
          status: 'Active',
        },
        {
          id: 6,
          name: 'Still ceramic mug',
          image: mug,
          category: 'Home & living',
          skus: ['CF-HOM-006-IVY'],
          price: 599,
          status: 'Active',
        },
        {
          id: 7,
          name: 'City laptop backpack',
          image: backpack,
          category: 'Bags & travel',
          skus: ['CF-BAG-007-BGE'],
          price: 2299,
          status: 'Inactive',
        },
        {
          id: 8,
          name: 'Studio headphones – travel edition',
          image: headphones,
          category: 'Electronics',
          skus: ['CF-AUD-008-BLK'],
          price: 3499,
          status: 'Active',
        },
        {
          id: 9,
          name: 'Daily travel bottle',
          image: bottle,
          category: 'Home & living',
          skus: ['CF-HOM-009-GRN'],
          price: 899,
          status: 'Active',
        },
      ] as const)
    : ([] as const)

export const categories = [...new Set(products.map((product) => product.category))]
