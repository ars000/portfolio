/** Пет-проекты — правьте массив, чтобы обновить карточки на сайте */
export const petProjectsData = [
  {
    id: 'pass',
    title: 'Генератор паролей',
    description:
      'Настраиваемый генератор надёжных паролей: длина, наборы символов и индикатор сложности. Генерация выполняется только в браузере.',
    image: './img/pet-projects/pass.webp',
    href: 'https://pass.ars000.ru/',
    repo: 'https://github.com/ars000/password-generator',
    technologies: ['React', 'TypeScript', 'Vite', 'Sass'],
  },
  {
    id: 'prompts',
    title: 'AI Prompt Studio',
    description:
      'Библиотека промптов с переменными, версиями и шаблонами. Поиск, коллекции, импорт и экспорт, оптимизатор текстов.',
    image: './img/pet-projects/prompts.webp',
    href: 'https://prompts.ars000.ru/',
    repo: 'https://github.com/ars000/AI-Prompt-Studio',
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Zustand', 'Vite'],
  },
  {
    id: 'recipe',
    title: 'Recipe AI',
    description:
      'Менеджер рецептов с каталогом, фильтрами и удобным просмотром блюд. Fullstack-приложение с отдельным API и общими типами.',
    image: './img/pet-projects/recipe.webp',
    href: 'https://recipe.ars000.ru/',
    repo: 'https://github.com/ars000/Recipe-AI',
    technologies: ['Angular', 'NestJS', 'Prisma', 'TypeScript'],
  },
  {
    id: 'patents',
    title: 'Напоминания по патентам',
    description:
      'Telegram-бот снимает с кадровиков ручной контроль патентов иностранных сотрудников: ежедневно проверяет сроки в Google Таблице и напоминает об оплате и уведомлениях. Работает на Google Apps Script, без отдельного сервера.',
    image: './img/pet-projects/patents.webp',
    repo: 'https://github.com/ars000/patents_bot',
    technologies: ['Google Apps Script', 'Telegram Bot API', 'JavaScript', 'Node.js'],
  },
  {
    id: 'docs',
    title: 'Генератор кадровых документов',
    description:
      'Windows-программа превращает выгрузку сотрудников из 1С:ЗУП (Excel/CSV) в пакет согласий на ПДн и трудовых договоров в Word. Данные остаются на компьютере пользователя. Готовый .exe.',
    image: './img/pet-projects/docs.webp',
    repo: 'https://github.com/ars000/personnel-docs-generator',
    technologies: ['Python', 'Tkinter', 'python-docx', 'openpyxl', 'PyInstaller'],
  },
];
