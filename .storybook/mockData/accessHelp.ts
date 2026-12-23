import { http, HttpResponse } from 'msw'

const faq = [
  ['how-can-i-get-access', 'How does access work?', 'Access depends on the item and your plan.'],
  [
    'what-can-i-access-with-each-user-plan',
    'What can I access with each user plan?',
    'Compare the permissions of each plan.'
  ],
  [
    'how-do-i-request-a-change-of-user-plan',
    'How can I change my plan?',
    'Select a plan and submit a request.'
  ],
  ['why-is-access-to-an-item-restricted', 'Why is access restricted?', 'Permissions vary by item.'],
  [
    'how-can-i-cite-impresso',
    'How should I cite Impresso?',
    'Credit the source, the institution and Impresso.'
  ]
].map(([id, title, summary]) => ({ id, title, summary, description: ['Full answer'] }))

export const accessHelp = http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
  HttpResponse.json({ en: { groups: [{ title: 'Access and use', faq }] } })
)
