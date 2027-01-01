# Проблемы для решения

## Критично

- [ ] Решить функциональность создания счёта.
  - [createInvoice.tsx](<src/app/(job)/createInvoice.tsx>) сейчас является только placeholder.
  - Кнопки сообщают о закрытии job или создании счёта, но фактически ничего не создают и не меняют статус job.

- [ ] Проверить и исправить сохранение изменений на экране JobPostDetails.
  - В [JobPostDetails.tsx](src/widgets/jobPostDetails/ui/JobPostDetails.tsx) пользователю разрешено добавлять line items через modal.
  - Эти записи пока хранятся только в локальном React state и исчезают после перезагрузки экрана.

## Высокий приоритет

- [ ] Проверить фактическое сохранение подписи и quote status.
  - Проверить поведение в зависимости от разрешений файловой системы и формата данных signature canvas.

- [ ] Проверить quote-to-job flow целиком.
  - Открыть quote -> collect signature -> confirm -> create job.
  - Проверить передачи `quoteId` и `customerId`.
  - Проверить загрузку title, customer и line items.
  - Проверить случай отсутствующей quote, request или customer ID.

- [ ] Проверить `quoteId` во всех состояниях создания job.
  - Обычное создание job с My Works или CreateEntityMenu не должно случайно использовать quote flow.
  - Quote flow должен сохранять связь job с quote.
  - Проверить повторное создание job для одной и той же quote.

## Средний приоритет

- [ ] Проверить route params на корректность.
  - Проверить `id`, `quoteId`, `customerId`, `jobId`, `teamId` и `timing`.
  - Не допускать передачи массива параметров туда, где ожидается строка.
  - Проверить пустые и невалидные значения.

- [ ] Проверить экран job details для всех status/state combinations.
  - Проверить open, scheduled, in_progress и завершённые jobs.
  - Проверить tabs Visit, Details и Notes.
  - Проверить AcceptJob, CancelJobProgress, timer и create report.

- [ ] Проверить команды звонка и SMS.
  - Проверить пустой или некорректный номер телефона.
  - Проверить обработку отказа от открывания `tel:` или `sms:` URL.
  - Проверить доступность и формат действий на iOS и Android.

- [ ] Проверить JobTimer после обновлений.
  - Проверить экспорты [jobTimer](src/features/jobTimer).
  - Проверить reset, resume, running state и длительные фоновые сессии.
  - Проверить сохранение elapsed time при повторном открытии job.

- [ ] Проверить QuoteDetails/QuoteSignature UI в портретной и альбомной ориентации.
  - В [app.json](app.json) ориентация изменена с portrait на default.
  - Убедиться, что signature screen корректно поворачивается и остается usable.

- [ ] Проверить `SafeAreaView` и layout Profile.
  - Profile был переведён с `SafeAreaView` на обычный `View`.
  - Проверить отступы status bar/notch на iOS.

## Низкий приоритет

- [ ] Удалить или заменить mock-данные для customer.
  - В [CreateJobPostWidget.tsx](src/widgets/createJobPost/ui/CreateJobPostWidget.tsx) используется mock-клиент с ID `0000`.
  - Нужны реальные данные customer или явный механизм выбора клиента.

- [ ] Удалить устаревшие demo-функции.
  - Demo-панель удалена из [Home.tsx](src/pages/home/ui/Home.tsx), но [seedDemoJobs.ts](src/shared/db/seedDemoJobs.ts) может быть неиспользуемым.
  - Проверить наличие других вызовов seed/demo кода.

- [ ] Проверить остаточные упоминания удалённого `BackFromSignatureButton`.
  - Файлы feature удалены, но старые импорты могут остаться вне текучего diff.

- [ ] Уточнить placeholder-функции и незавершённые actions.
  - `Create invoice` не реализован.
  - Редактирование instructions сообщается как недоступное.
  - Client details сообщается как недоступные.
  - Назначение некоторых `more actions` нужно доработать.

- [ ] Проверить зависимости и форматирование.
  - Запустить lint и format/check.
  - Проверить неиспользуемые imports, особенно после удаления signature back button и demo UI.

## Проверить ошибочные или неполные состояния

- [ ] При загрузке quote без `quoteId` не показывать ошибку загрузки как успешный empty state.
- [ ] При пустом `id` job показывать понятное сообщение и корректно блокировать загрузку.
- [ ] При ошибке team status предлагать retry или team setup.
- [ ] При отсутствии customer/phone/address избегать некорректного вызова map, call или SMS.
- [ ] При отсутствии quote line items не путать state с отсутствующей quote-связью.
- [ ] При quote line item с некорректными значениями не допускать переполнение числа или неверный subtotal.
