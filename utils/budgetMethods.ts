import type { BudgetMethod } from '~/types/finance'

export const defaultBudgetMethods: BudgetMethod[] = [
  {
    id: '50-30-20',
    name: '50 / 30 / 20',
    description:
      'Un punto de partida equilibrado para cubrir necesidades, disfrutar con control y construir futuro financiero.',
    recommendedFor: 'Personas con obligaciones estables y margen suficiente después de cubrir lo esencial.',
    custom: false,
    categories: [
      {
        id: 'needs',
        name: 'Necesidades',
        percentage: 50,
        description: 'Gastos esenciales que necesitas para vivir y cumplir tus responsabilidades.',
        examples: ['Vivienda', 'Servicios', 'Mercado', 'Transporte', 'Salud', 'Cuotas mínimas'],
      },
      {
        id: 'wants',
        name: 'Deseos',
        percentage: 30,
        description: 'Gastos que disfrutas, pero puedes reducir temporalmente si necesitas ajustar tus finanzas.',
        examples: ['Restaurantes', 'Ropa', 'Entretenimiento', 'Viajes', 'Tecnología'],
      },
      {
        id: 'future',
        name: 'Futuro financiero',
        percentage: 20,
        description: 'Dinero para fortalecer tu estabilidad y cumplir objetivos.',
        examples: ['Ahorro', 'Fondo de emergencia', 'Inversión', 'Abonos extra a deudas'],
      },
    ],
  },
  {
    id: '50-40-10',
    name: '50 / 40 / 10',
    description:
      'Da más espacio al gasto flexible, manteniendo una porción de ahorro. Úsalo solo si encaja con tu situación real.',
    recommendedFor: 'Personas con gastos esenciales controlados que temporalmente necesitan más flexibilidad.',
    custom: false,
    categories: [
      {
        id: 'needs',
        name: 'Necesidades',
        percentage: 50,
        description: 'Obligaciones y gastos esenciales.',
        examples: ['Vivienda', 'Servicios', 'Mercado', 'Transporte'],
      },
      {
        id: 'wants',
        name: 'Flexibles',
        percentage: 40,
        description: 'Gastos personales que puedes ajustar.',
        examples: ['Salidas', 'Ropa', 'Entretenimiento'],
      },
      {
        id: 'future',
        name: 'Ahorro',
        percentage: 10,
        description: 'Reserva mínima para no dejar de construir estabilidad.',
        examples: ['Ahorro', 'Fondo de emergencia'],
      },
    ],
  },
  {
    id: '70-20-10',
    name: '70 / 20 / 10',
    description: 'Agrupa la mayoría de gastos en una sola bolsa y separa dinero para futuro y objetivos.',
    recommendedFor: 'Personas que prefieren un presupuesto simple con pocas categorías.',
    custom: false,
    categories: [
      {
        id: 'expenses',
        name: 'Gastos',
        percentage: 70,
        description: 'Todos tus gastos mensuales.',
        examples: ['Vivienda', 'Comida', 'Servicios', 'Transporte', 'Ocio'],
      },
      {
        id: 'future',
        name: 'Ahorro / deuda',
        percentage: 20,
        description: 'Fortalece tu futuro o acelera el pago de deudas.',
        examples: ['Ahorro', 'Abonos extra', 'Inversión'],
      },
      {
        id: 'goals',
        name: 'Metas',
        percentage: 10,
        description: 'Dinero destinado a objetivos específicos.',
        examples: ['Viaje', 'Moto', 'PC', 'Estudio'],
      },
    ],
  },
]
