/** Aktivan plan kome taj dan pripada; van plana trening se čuva samostalno (null). */
export const planFor = (plans, day) =>
  plans.find((plan) =>
    plan.status === 'active' && plan.starts_on <= day && (!plan.ends_on || day <= plan.ends_on))?.id ?? null
