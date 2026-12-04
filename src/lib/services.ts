export interface ServiceDefinition {
  id: string;
  name: string;
  shortDescription: string;
  category: 'osteopathy' | 'massage' | 'ayurvedic' | 'specialized';
  pricing: Record<30 | 45 | 60 | 120, number>; // Provisional CAD rates
  image?: string;
  popular?: boolean;
}

export const CLINIC_INFO = {
  name: 'Mohani Osteopathy Wellness Clinic',
  practitioner: 'Bablu Mehta',
  practitionerTitle: 'Osteopathy therapist',
  address: '136 Couling Crescent',
  city: 'Guelph',
  province: 'Ontario',
  postalCode: 'N1E 0K9',
  country: 'Canada',
  phone: '647-588-1598',
  email: 'mohaniosteopathy@gmail.com',
  domain: 'mohaniosteopathy.ca',
  hours: 'Monday – Friday: 9:00 AM – 5:00 PM',
  timezone: 'America/Toronto',
  bufferMinutes: 30,
  durations: [30, 45, 60, 120] as const,
};

export const CLINIC_SERVICES: ServiceDefinition[] = [
  {
    id: 'osteopathy',
    name: 'Osteopathy Assessment & Therapy',
    shortDescription: 'Holistic hands-on therapy focusing on structural alignment, gentle joint mobility, and musculoskeletal balance.',
    category: 'osteopathy',
    popular: true,
    pricing: {
      30: 75,
      45: 105,
      60: 135,
      120: 240,
    },
  },
  {
    id: 'deep-tissue-full-body',
    name: 'Full Body & Deep Tissue Massage',
    shortDescription: 'Targeted therapeutic pressure designed to alleviate chronic muscle tension, relieve stiffness, and restore vitality.',
    category: 'massage',
    popular: true,
    pricing: {
      30: 65,
      45: 90,
      60: 110,
      120: 200,
    },
  },
  {
    id: 'prenatal-postpartum',
    name: 'Pre & Postnatal Body Therapy',
    shortDescription: 'Nurturing, supportive care tailored for expecting and new mothers to ease body aches and restore balance.',
    category: 'specialized',
    popular: true,
    pricing: {
      30: 65,
      45: 90,
      60: 110,
      120: 200,
    },
  },
  {
    id: 'hot-stone',
    name: 'Hot Stone Therapy',
    shortDescription: 'Smooth heated basalt stones combined with therapeutic glide to melt away deep muscular stress and improve circulation.',
    category: 'massage',
    pricing: {
      30: 70,
      45: 100,
      60: 125,
      120: 220,
    },
  },
  {
    id: 'shirodhara',
    name: 'Shirodhara Ayurvedic Therapy',
    shortDescription: 'Traditional Ayurvedic therapy with a continuous stream of warm herbal oil poured onto the forehead to soothe the nervous system.',
    category: 'ayurvedic',
    popular: true,
    pricing: {
      30: 70,
      45: 95,
      60: 120,
      120: 220,
    },
  },
  {
    id: 'swedish-massage',
    name: 'Swedish Relaxation Massage',
    shortDescription: 'Classic long soothing strokes to calm the nervous system, increase circulation, and promote overall rejuvenation.',
    category: 'massage',
    pricing: {
      30: 60,
      45: 85,
      60: 110,
      120: 195,
    },
  },
  {
    id: 'aromatherapy-massage',
    name: 'Aromatherapy Massage',
    shortDescription: 'Therapeutic massage complemented by carefully selected essential plant oils to balance mind and body.',
    category: 'massage',
    pricing: {
      30: 65,
      45: 90,
      60: 115,
      120: 205,
    },
  },
  {
    id: 'focused-massage',
    name: 'Focused Head, Neck, Shoulder & Back',
    shortDescription: 'Concentrated relief targeting upper-body tension, postural strain, and stress-related tightness.',
    category: 'massage',
    pricing: {
      30: 60,
      45: 85,
      60: 105,
      120: 190,
    },
  },
  {
    id: 'senior-massage',
    name: 'Senior Gentle Care Therapy',
    shortDescription: 'Gentle, comforting therapeutic bodywork adapted for seniors to improve mobility, ease stiffness, and promote relaxation.',
    category: 'specialized',
    pricing: {
      30: 60,
      45: 80,
      60: 100,
      120: 180,
    },
  },
  {
    id: 'baby-massage',
    name: 'Baby Massage & Care',
    shortDescription: 'Soothing, delicate tactile care and gentle guidance to support infants and promote peaceful sleep and comfort.',
    category: 'specialized',
    pricing: {
      30: 55,
      45: 75,
      60: 95,
      120: 170,
    },
  },
];
