import headphones from '../../../assets/headphones.jpg'
import backpack from '../../../assets/backpack.jpg'
import bottle from '../../../assets/bottle.jpg'
import sneakers from '../../../assets/sneakers.jpg'

// Illustrative design content, not a catalog contract or an availability claim.
// Product cards are rendered in development only. No network or mock API exists.
export const catalogPreview =
  import.meta.env.DEV && import.meta.env.CF_FIXTURES
    ? ([
        {
          name: 'Studio wireless headphones',
          category: 'Electronics',
          image: headphones,
          samplePrice: 3999,
        },
        {
          name: 'Everyday commuter backpack',
          category: 'Bags & travel',
          image: backpack,
          samplePrice: 2499,
        },
        {
          name: 'Trail insulated bottle',
          category: 'Home & living',
          image: bottle,
          samplePrice: 1299,
        },
        {
          name: 'Cloud everyday sneakers',
          category: 'Footwear',
          image: sneakers,
          samplePrice: 2999,
        },
      ] as const)
    : ([] as const)
