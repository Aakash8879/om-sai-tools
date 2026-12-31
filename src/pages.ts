/** The site's address. Change it here, in index.html and in public/robots.txt if the shop gets its own domain. */
export const SITE = 'https://om-sai-tools.vercel.app/';

export interface ProductPage {
  slug: string;
  name: string;
  /** Browser and search result title, at most 60 characters. */
  title: string;
  /** Search result summary, at most 160 characters. */
  description: string;
  heading: string;
  lead: string;
  alt: string;
  /** Choices this page fills in on the quotation form. */
  product: string;
  job: string;
  /** Completes "I have a drawing for ..." in the WhatsApp message. */
  drawingFor: string;
  facts: ReadonlyArray<readonly [string, string]>;
  sections: ReadonlyArray<readonly [string, ...string[]]>;
  send: readonly string[];
  questions: ReadonlyArray<readonly [string, string]>;
}

const PROFILES = 'V point, flat, radius, concave';
const OVERSEAS = ['Can I order from outside India?', 'Yes, enquiries from overseas are welcome. Price, currency, lead time, payment and delivery terms are confirmed in writing for each order.'] as const;

export const PRODUCT_PAGES: readonly ProductPage[] = [
  {
    slug: 'posalux-diamond-tools',
    name: 'Posalux diamond tools',
    title: 'Posalux Diamond Tools for Jewellery, Mumbai | Om Sai Tools',
    description: 'Posalux-type diamond tools for faceting bangles, chains and rings. Made to your profile by Om Sai Tools, Mumbai, India. Send a drawing or sample for a quote.',
    heading: 'Posalux diamond tools for jewellery faceting',
    lead: 'Diamond tools for Posalux-type faceting machines, used to cut bright patterns on bangles, chains and rings.',
    alt: 'Three Posalux-type diamond faceting tools with V point and radius tips on steel shanks',
    product: 'Posalux diamond tool',
    job: 'New tool',
    drawingFor: 'a Posalux diamond tool',
    facts: [['Machines', 'Posalux-type faceting machines'], ['Workpieces', 'Bangles, chains, rings'], ['Tip profiles', PROFILES], ['Made in', 'Mumbai, India']],
    sections: [
      ['What the tool does', 'A faceting machine spins the diamond tool at speed and brings it to the metal for a short, shallow cut. Each cut leaves one bright facet. The machine then moves the workpiece to the next position, and the facets build up into a pattern.'],
      ['How the profile sets the pattern', 'The tip is the only part that touches the metal, so its shape becomes the shape of the cut. A V point leaves a sharp groove, a radius leaves a rounded one, a flat tip leaves a flat band and a concave tip leaves a raised, rounded form.', 'The V angle and the tip width decide how deep and how wide each cut looks.'],
    ],
    send: ['The machine and how the tool is held', 'Tip profile, with angle or radius', 'Tip width, in millimetres or inches', 'The metal and the piece being cut', 'Quantity'],
    questions: [
      ['Can you copy a tool I already use?', 'Send the sample tool, or a drawing with its dimensions. The workshop will confirm what can be made before you order.'],
      ['Is Om Sai Tools part of Posalux?', 'No. Posalux is a trademark of its owner. The name is used here only to describe the type of machine the tools are for.'],
      OVERSEAS,
    ],
  },
  {
    slug: 'custom-pcd-tools',
    name: 'Custom PCD tools',
    title: 'Custom PCD Diamond Tools, Made to Drawing | Om Sai Tools',
    description: 'Custom PCD (polycrystalline diamond) cutting tools made to your drawing or sample: V point, flat, radius or concave. Om Sai Tools, Mumbai, India, since 2006.',
    heading: 'Custom PCD diamond tools, made to your drawing',
    lead: 'Polycrystalline diamond tools profiled to the geometry you supply, for jewellery and other precision cutting.',
    alt: 'Custom PCD cutting tool with a V point diamond tip brazed to a steel shank',
    product: 'Custom PCD tool',
    job: 'New tool',
    drawingFor: 'a custom PCD tool',
    facts: [['Tip material', 'PCD (polycrystalline diamond)'], ['Tip profiles', PROFILES], ['Made from', 'Drawing, sample tool or finished pattern'], ['Made in', 'Mumbai, India']],
    sections: [
      ['What PCD is', 'PCD stands for polycrystalline diamond: many small diamond grains sintered into one solid piece. It is much harder than carbide, so an edge ground on it stays sharp for longer in soft, non-ferrous metals.'],
      ['How the tool is built', 'The diamond tip is brazed to a steel shank. The braze carries the cutting load, and the shank holds the tip rigid in the machine.'],
      ['Which metals it suits', 'PCD is suited to gold, silver, platinum, brass, copper and aluminium. It is not normally used on steel, because diamond reacts with iron at cutting temperature and wears quickly.'],
    ],
    send: ['A drawing, a sample tool or the finished pattern', 'Tip profile, with angle or radius', 'Tip width and shank size', 'The metal being cut and the machine', 'Quantity'],
    questions: [
      ['Do I need a technical drawing?', 'No. A sample tool, or a piece showing the finished pattern, is also a starting point. You can preview a tip shape and width in the quotation form.'],
      ['Can I give dimensions in inches?', 'Yes. The form shows both millimetres and inches.'],
      OVERSEAS,
    ],
  },
  {
    slug: 'flywheel-cutters',
    name: 'Flywheel cutters',
    title: 'Diamond Flywheel Cutters for Jewellery | Om Sai Tools',
    description: 'Diamond flywheel cutters (fly cutters) for flat, mirror-bright facets on gold and silver jewellery. Made in Mumbai, India by Om Sai Tools. Ask for a quote.',
    heading: 'Diamond flywheel cutters for bright facets',
    lead: 'Rim-mounted diamond cutters, also called fly cutters, that take one fast, shallow cut per revolution.',
    alt: 'Diamond flywheel cutter with a single diamond tool bolted to the rim of a steel wheel',
    product: 'Flywheel cutter',
    job: 'New tool',
    drawingFor: 'a flywheel cutter',
    facts: [['Mounting', 'On the rim of the flywheel'], ['Surface', 'Flat, mirror-bright facets'], ['Tip profiles', PROFILES], ['Made in', 'Mumbai, India']],
    sections: [
      ['How a flywheel cutter works', 'The diamond tool sits on the rim of a heavy spinning wheel. Once per turn the tip meets the metal, takes a thin cut and leaves again. The weight of the wheel keeps its speed steady through the cut.'],
      ['Why the facet is bright', 'Each facet is made by a clean, single pass of a sharp diamond edge rather than by rubbing. A steady wheel, a sharp edge and a shallow cut all help to give a mirror-like surface.'],
    ],
    send: ['The wheel or holder the cutter fits', 'Tip profile, with angle or radius', 'Tip width', 'The metal and the piece being cut', 'Quantity'],
    questions: [
      ['Is a flywheel cutter the same as a fly cutter?', 'In jewellery faceting the two names are generally used for the same idea: one diamond edge on a spinning wheel that cuts once per turn.'],
      ['Which pieces is it used on?', 'It is used to cut facets on pieces such as bangles, rings and chains.'],
      OVERSEAS,
    ],
  },
  {
    slug: 'diamond-tool-modification',
    name: 'Diamond tool modification',
    title: 'Diamond Tool Modification & Regrinding | Om Sai Tools',
    description: 'Existing diamond tools reprofiled and ground to a new edge by Om Sai Tools, Mumbai, India. Send the tool and the geometry you need for a quotation.',
    heading: 'Diamond tool modification and regrinding',
    lead: 'Existing diamond tools ground again on the wheel, to the edge geometry you specify.',
    alt: 'Diamond tool being reground on a rotating polishing wheel',
    product: 'Custom PCD tool',
    job: 'Modify an existing tool',
    drawingFor: 'the modification of a diamond tool',
    facts: [['You supply', 'The tool and the geometry you need'], ['Tip profiles', PROFILES], ['Workshop', 'Goregaon West, Mumbai']],
    sections: [
      ['What modification means', 'The diamond tip is ground on a wheel until it has the new profile. Grinding a diamond tip to a fresh edge is also known as relapping, regrinding or resharpening.'],
      ['When it makes sense', 'It can be worth considering when the tip has gone dull or you need a different angle, and enough diamond is left. Grinding removes a little diamond each time, so a badly chipped or very short tip may be better replaced.'],
    ],
    send: ['A clear photo of the tool and its tip', 'The profile it has now, if you know it', 'The profile, angle or radius you need', 'Tip width', 'Number of tools'],
    questions: [
      ['Can every tool be modified?', 'No. It depends on how much diamond is left and on the damage. The workshop will tell you after seeing the tool.'],
      ['How do I send the tool?', 'Contact the workshop first. They will confirm whether to send it and how.'],
    ],
  },
];
