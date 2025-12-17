// Telegram Bot Core Library
// Handles bot initialization, message sending, and API interactions

import { Redis } from "@upstash/redis"

let redisInstance: Redis | null = null

export function getRedis(): Redis | null {
  if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) {
    console.warn("[v0] Redis environment variables not configured")
    return null
  }

  if (!redisInstance) {
    try {
      redisInstance = new Redis({
        url: process.env.KV_REST_API_URL,
        token: process.env.KV_REST_API_TOKEN,
      })
    } catch (error) {
      console.error("[v0] Failed to create Redis instance:", error)
      return null
    }
  }
  return redisInstance
}

export interface TelegramUser {
  userId: string
  username?: string
  firstName?: string
  role: "Admin" | "User"
  status: "Active" | "Blocked"
  currentState:
    | "Idle"
    | "CreatingProduct_Name"
    | "CreatingProduct_Details"
    | "CreatingProduct_Price"
    | "CreatingProduct_Confirm" // Added confirmation state for product creation
    | "DeletingProduct"
    | "UnblockingUser"
    | "SupportMode"
    | "AdminReplyMode"
    | "UserReplyMode"
    | "WaitingForPaymentProof"
    | "SubmittingReview_Content"
    | "SubmittingReview_Rating"
  metadata?: Record<string, any>
}

export interface Product {
  id: string
  name: string
  details: string
  price: string
  deepLink: string
  createdBy: string
  createdAt: number
}

export interface SupportTicket {
  id: string
  userId: string
  username?: string
  adminId?: string
  status: "Open" | "Closed"
  createdAt: number
  messages: Array<{
    from: "User" | "Admin"
    message: string
    timestamp: number
  }>
}

export interface PaymentProof {
  id: string
  userId: string
  username?: string
  productId: string
  cryptoType: "BTC" | "ETH" | "LTC" | "USDT-TRC20"
  imageUrl: string
  status: "Pending" | "Confirmed" | "Rejected"
  timestamp: number
}

export interface Review {
  id: string
  userId: string
  username?: string
  firstName?: string
  content: string
  imageFileId?: string
  rating: number
  timestamp: number
}

export interface TelegramMessage {
  message_id: number
  chat: { id: number }
  text?: string
}

// Telegram Bot API Configuration
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!
const TELEGRAM_API_URL = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`

// Crypto wallet addresses
const CRYPTO_ADDRESSES = {
  BTC: process.env.CRYPTO_BTC_ADDRESS || "bc1q...your...btc...address",
  ETH: process.env.CRYPTO_ETH_ADDRESS || "0x...your...eth...address",
  LTC: process.env.CRYPTO_LTC_ADDRESS || "L...your...ltc...address",
  "USDT-TRC20": process.env.CRYPTO_USDT_ADDRESS || "T...your...usdt...address",
}

// Database Key Helpers
export const DB_KEYS = {
  user: (userId: string) => `telegram:user:${userId}`,
  product: (productId: string) => `telegram:product:${productId}`,
  allProducts: () => "telegram:products:all",
  ticket: (ticketId: string) => `telegram:ticket:${ticketId}`,
  userTicket: (userId: string) => `telegram:user:${userId}:ticket`,
  payment: (paymentId: string) => `telegram:payment:${paymentId}`,
  blockedUsers: () => "telegram:users:blocked",
  productCounter: () => "telegram:product:counter",
  userLastMessages: (userId: string) => `telegram:user:${userId}:lastMessages`,
  allReviews: () => "telegram:reviews:all",
  review: (reviewId: string) => `telegram:review:${reviewId}`,
  botWelcomeSettings: () => "bot:welcome_settings",
}

export interface BotWelcomeSettings {
  welcomeImage: string
  welcomeMessage: string
}

export async function getBotWelcomeSettingsDirect(): Promise<BotWelcomeSettings> {
  const redis = getRedis()
  if (!redis) {
    return {
      welcomeImage: "",
      welcomeMessage: "Welcome to Scream eShop!\n\nBrowse products and make secure purchases.",
    }
  }
  try {
    const settings = await redis.get<BotWelcomeSettings>(DB_KEYS.botWelcomeSettings())
    return (
      settings || {
        welcomeImage: "",
        welcomeMessage: "Welcome to Scream eShop!\n\nBrowse products and make secure purchases.",
      }
    )
  } catch {
    return {
      welcomeImage: "",
      welcomeMessage: "Welcome to Scream eShop!\n\nBrowse products and make secure purchases.",
    }
  }
}

// User Management
export async function getUser(userId: string): Promise<TelegramUser | null> {
  const redis = getRedis()
  if (!redis) return null
  return await redis.get<TelegramUser>(DB_KEYS.user(userId))
}

export async function createUser(
  userId: string,
  username?: string,
  role: "Admin" | "User" = "User",
  firstName?: string,
): Promise<TelegramUser> {
  const redis = getRedis()
  const user: TelegramUser = {
    userId,
    username,
    firstName,
    role,
    status: "Active",
    currentState: "Idle",
  }
  if (redis) {
    await redis.set(DB_KEYS.user(userId), user)
  }
  return user
}

export async function updateUser(userId: string, updates: Partial<TelegramUser>): Promise<void> {
  const redis = getRedis()
  if (!redis) return
  const user = await getUser(userId)
  if (user) {
    await redis.set(DB_KEYS.user(userId), { ...user, ...updates })
  }
}

export async function blockUser(userId: string): Promise<void> {
  const redis = getRedis()
  if (!redis) return
  await updateUser(userId, { status: "Blocked", currentState: "Idle" })
  const blocked = (await redis.get<string[]>(DB_KEYS.blockedUsers())) || []
  if (!blocked.includes(userId)) {
    blocked.push(userId)
    await redis.set(DB_KEYS.blockedUsers(), blocked)
  }
}

export async function unblockUser(userId: string): Promise<void> {
  const redis = getRedis()
  if (!redis) return
  await updateUser(userId, { status: "Active" })
  const blocked = (await redis.get<string[]>(DB_KEYS.blockedUsers())) || []
  const filtered = blocked.filter((id) => id !== userId)
  await redis.set(DB_KEYS.blockedUsers(), filtered)
}

export async function getBlockedUsers(): Promise<string[]> {
  const redis = getRedis()
  if (!redis) return []
  return (await redis.get<string[]>(DB_KEYS.blockedUsers())) || []
}

// Product Management
export async function generateProductId(): Promise<string> {
  const redis = getRedis()
  if (!redis) return `Product-M${Date.now()}`
  const counter = ((await redis.get<number>(DB_KEYS.productCounter())) || 0) + 1
  await redis.set(DB_KEYS.productCounter(), counter)
  return `Product-M${String(counter).padStart(2, "0")}`
}

export async function createProduct(name: string, details: string, price: string, createdBy: string): Promise<Product> {
  const redis = getRedis()

  if (!redis) {
    throw new Error("Database not available. Please check Redis configuration.")
  }

  const id = await generateProductId()
  const botUsername = process.env.TELEGRAM_BOT_USERNAME || "YourBotUsername"
  const deepLink = `https://t.me/${botUsername}?start=${id}`

  const product: Product = {
    id,
    name,
    details,
    price,
    deepLink,
    createdBy,
    createdAt: Date.now(),
  }

  try {
    await redis.set(DB_KEYS.product(id), product)
    const allProducts = (await redis.get<string[]>(DB_KEYS.allProducts())) || []
    allProducts.push(id)
    await redis.set(DB_KEYS.allProducts(), allProducts)
    console.log("[v0] Product saved to database:", id)
  } catch (error) {
    console.error("[v0] Failed to save product:", error)
    throw new Error("Failed to save product to database")
  }

  return product
}

export async function getProduct(productId: string): Promise<Product | null> {
  const redis = getRedis()
  if (!redis) return null
  return await redis.get<Product>(DB_KEYS.product(productId))
}

export async function getAllProducts(): Promise<Product[]> {
  const redis = getRedis()
  if (!redis) return []
  const productIds = (await redis.get<string[]>(DB_KEYS.allProducts())) || []
  const products = await Promise.all(productIds.map((id) => getProduct(id)))
  return products.filter((p) => p !== null) as Product[]
}

export async function deleteProduct(productId: string): Promise<void> {
  const redis = getRedis()
  if (!redis) return
  await redis.del(DB_KEYS.product(productId))
  const allProducts = (await redis.get<string[]>(DB_KEYS.allProducts())) || []
  const filtered = allProducts.filter((id) => id !== productId)
  await redis.set(DB_KEYS.allProducts(), filtered)
}

// Support Ticket Management
export async function createSupportTicket(userId: string, username?: string): Promise<SupportTicket> {
  const redis = getRedis()
  const ticketId = `ticket-${userId}-${Date.now()}`
  const ticket: SupportTicket = {
    id: ticketId,
    userId,
    username,
    status: "Open",
    createdAt: Date.now(),
    messages: [],
  }
  if (redis) {
    await redis.set(DB_KEYS.ticket(ticketId), ticket)
    await redis.set(DB_KEYS.userTicket(userId), ticketId)
  }
  return ticket
}

export async function getUserTicket(userId: string): Promise<SupportTicket | null> {
  const redis = getRedis()
  if (!redis) return null
  const ticketId = await redis.get<string>(DB_KEYS.userTicket(userId))
  if (!ticketId) return null
  return await redis.get<SupportTicket>(DB_KEYS.ticket(ticketId))
}

export async function closeSupportTicket(userId: string): Promise<void> {
  const redis = getRedis()
  if (!redis) return
  const ticketId = await redis.get<string>(DB_KEYS.userTicket(userId))
  if (ticketId) {
    const ticket = await redis.get<SupportTicket>(DB_KEYS.ticket(ticketId))
    if (ticket) {
      ticket.status = "Closed"
      await redis.set(DB_KEYS.ticket(ticketId), ticket)
    }
    await redis.del(DB_KEYS.userTicket(userId))
  }
}

export async function addTicketMessage(userId: string, from: "User" | "Admin", message: string): Promise<void> {
  const redis = getRedis()
  if (!redis) return
  const ticketId = await redis.get<string>(DB_KEYS.userTicket(userId))
  if (ticketId) {
    const ticket = await redis.get<SupportTicket>(DB_KEYS.ticket(ticketId))
    if (ticket) {
      ticket.messages.push({ from, message, timestamp: Date.now() })
      await redis.set(DB_KEYS.ticket(ticketId), ticket)
    }
  }
}

// Payment Management
export async function createPaymentProof(
  userId: string,
  username: string | undefined,
  productId: string,
  cryptoType: "BTC" | "ETH" | "LTC" | "USDT-TRC20",
  imageUrl: string,
): Promise<PaymentProof> {
  const redis = getRedis()
  const paymentId = `payment-${userId}-${Date.now()}`
  const payment: PaymentProof = {
    id: paymentId,
    userId,
    username,
    productId,
    cryptoType,
    imageUrl,
    status: "Pending",
    timestamp: Date.now(),
  }
  if (redis) {
    await redis.set(DB_KEYS.payment(paymentId), payment)
  }
  return payment
}

export async function trackMessageToDelete(userId: string, messageId: number, chatId: string): Promise<void> {
  const redis = getRedis()
  if (!redis) return
  const key = DB_KEYS.userLastMessages(userId)
  const messages = (await redis.get<Array<{ messageId: number; chatId: string }>>(key)) || []
  messages.push({ messageId, chatId })
  await redis.set(key, messages)
}

export async function deleteTrackedMessages(userId: string): Promise<void> {
  const redis = getRedis()
  if (!redis) return
  const key = DB_KEYS.userLastMessages(userId)
  const messages = (await redis.get<Array<{ messageId: number; chatId: string }>>(key)) || []

  for (const msg of messages) {
    try {
      await deleteMessage(msg.chatId, msg.messageId)
    } catch {
      // Ignore errors when deleting messages
    }
  }

  await redis.del(key)
}

// Telegram API Helpers
export async function sendMessage(chatId: string | number, text: string, keyboard?: any): Promise<TelegramMessage> {
  const payload: any = {
    chat_id: chatId,
    text,
    parse_mode: "Markdown",
  }

  if (keyboard) {
    payload.reply_markup = keyboard
  }

  const response = await fetch(`${TELEGRAM_API_URL}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })

  const result = await response.json()
  if (!result.ok) {
    console.error("[v0] sendMessage error:", result)
  }
  return result.result as TelegramMessage
}

export async function sendPhoto(
  chatId: string | number,
  photo: string,
  caption?: string,
  keyboard?: any,
): Promise<TelegramMessage> {
  const payload: any = {
    chat_id: chatId,
    photo: photo,
    parse_mode: "Markdown",
  }

  if (caption && caption.trim()) {
    payload.caption = caption
  }

  if (keyboard) {
    payload.reply_markup = keyboard
  }

  console.log("[v0] sendPhoto payload:", JSON.stringify(payload, null, 2))

  const response = await fetch(`${TELEGRAM_API_URL}/sendPhoto`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })

  const result = await response.json()
  if (!result.ok) {
    console.error("[v0] sendPhoto error:", result)
    if (caption) {
      return await sendMessage(chatId, caption, keyboard)
    }
  }
  return result.result as TelegramMessage
}

export async function editMessageText(
  chatId: string | number,
  messageId: number,
  text: string,
  keyboard?: any,
): Promise<TelegramMessage> {
  const payload: any = {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "Markdown",
  }

  if (keyboard) {
    payload.reply_markup = keyboard
  }

  const response = await fetch(`${TELEGRAM_API_URL}/editMessageText`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })

  const result = await response.json()
  return result.result as TelegramMessage
}

export async function deleteMessage(chatId: string | number, messageId: number): Promise<boolean> {
  const response = await fetch(`${TELEGRAM_API_URL}/deleteMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      message_id: messageId,
    }),
  })

  const result = await response.json()
  return result.ok
}

export async function sendAnimatedProgressBar(
  chatId: string | number,
  options: {
    totalSteps?: number
    delayMs?: number
    startText?: string
    completeText?: string
  } = {},
): Promise<TelegramMessage> {
  const totalSteps = options.totalSteps ?? 10
  const delayMs = options.delayMs ?? 800
  const startText = options.startText ?? "Loading..."
  const completeText = options.completeText ?? "Done"

  const filledChar = "▰"
  const emptyChar = "▱"
  const barLength = 10

  const generateBar = (percent: number): string => {
    const filledLength = Math.floor((percent / 100) * barLength)
    const emptyLength = barLength - filledLength
    return filledChar.repeat(filledLength) + emptyChar.repeat(emptyLength) + ` ${percent}%`
  }

  const message = await sendMessage(chatId, `${startText}\n${generateBar(0)}`)

  for (let i = 1; i <= totalSteps; i++) {
    await new Promise((resolve) => setTimeout(resolve, delayMs))
    const percent = Math.round((i / totalSteps) * 100)
    try {
      await editMessageText(
        chatId,
        message.message_id,
        i === totalSteps ? completeText : `${startText}\n${generateBar(percent)}`,
      )
    } catch {
      // Ignore Telegram "message is not modified" errors
    }
  }

  return message
}

// Keyboard Layouts
export function getAdminMainMenu() {
  return {
    keyboard: [[{ text: "✚ Create Products" }, { text: "⌘ View Products" }], [{ text: "☠ Blocked Users" }]],
    resize_keyboard: true,
  }
}

export function getUserMainMenu() {
  return {
    keyboard: [[{ text: "⌘ Visit Channel" }, { text: "∆ Support" }], [{ text: "Reviews ✰" }], [{ text: "✦ FAQs" }]],
    resize_keyboard: true,
  }
}

export function getBackButton() {
  return {
    keyboard: [[{ text: "☚ Back" }]],
    resize_keyboard: true,
  }
}

export function getCreateProductButtons() {
  return {
    keyboard: [[{ text: "✔ Create" }, { text: "☚ Back" }]],
    resize_keyboard: true,
  }
}

export function getDeleteProductButtons() {
  return {
    keyboard: [[{ text: "✗ Delete Product" }, { text: "☚ Back" }]],
    resize_keyboard: true,
  }
}

export function getUnblockUserButtons() {
  return {
    keyboard: [[{ text: "🜼 UnBlock" }, { text: "☚ Back" }]],
    resize_keyboard: true,
  }
}

export function getBuyProductButtons() {
  return {
    keyboard: [[{ text: "₿ Buy" }, { text: "🜼 Cancel" }]],
    resize_keyboard: true,
  }
}

export function getCryptoSelectionButtons() {
  return {
    keyboard: [
      [{ text: "₿ BTC" }, { text: "⟠ ETH" }, { text: "Ł LTC" }, { text: "Ŧ USDT-TRC20" }],
      [{ text: "🜼 Cancel" }],
    ],
    resize_keyboard: true,
  }
}

export function getWaitingForProofButtons() {
  return {
    keyboard: [[{ text: "🜼 Cancel" }]],
    resize_keyboard: true,
  }
}

export function getSupportTicketButtons() {
  return {
    keyboard: [[{ text: "Close Ticket" }]],
    resize_keyboard: true,
  }
}

export function getUserReplyButtons() {
  return {
    keyboard: [[{ text: "Stop Reply Mode" }, { text: "Close Ticket" }]],
    resize_keyboard: true,
  }
}

export function getAdminReplyButtons() {
  return {
    keyboard: [[{ text: "Stop Reply Mode" }]],
    resize_keyboard: true,
  }
}

export function getInlinePaymentAdminButtons(userId: string) {
  return {
    inline_keyboard: [
      [{ text: "➣ Reply", callback_data: `reply:${userId}` }],
      [{ text: "☠ Block User", callback_data: `block:${userId}` }],
    ],
  }
}

export function getInlineSupportAdminButtons(userId: string) {
  return {
    inline_keyboard: [
      [{ text: "➣ Reply", callback_data: `reply:${userId}` }],
      [{ text: "End Session", callback_data: `end_session:${userId}` }],
      [{ text: "☠ Block User", callback_data: `block:${userId}` }],
    ],
  }
}

export function getCryptoAddress(type: "BTC" | "ETH" | "LTC" | "USDT-TRC20"): string {
  return CRYPTO_ADDRESSES[type]
}

// Review functions
export async function createReview(
  userId: string,
  firstName: string | undefined,
  content: string,
  rating: number,
  imageFileId?: string,
): Promise<Review> {
  const redis = getRedis()
  const reviewId = `review-${userId}-${Date.now()}`
  const review: Review = {
    id: reviewId,
    userId,
    firstName,
    content,
    imageFileId,
    rating: Math.min(5, Math.max(1, rating)),
    timestamp: Date.now(),
  }

  if (redis) {
    await redis.set(DB_KEYS.review(reviewId), review)
    const allReviews = (await redis.get<string[]>(DB_KEYS.allReviews())) || []
    allReviews.push(reviewId)
    await redis.set(DB_KEYS.allReviews(), allReviews)
  }

  return review
}

export function generateStarRating(rating: number): string {
  const filled = "★"
  const empty = "☆"
  const validRating = Math.min(5, Math.max(1, rating))
  return filled.repeat(validRating) + empty.repeat(5 - validRating)
}

export async function sendReviewToChannel(channelId: string, review: Review): Promise<TelegramMessage> {
  const starRating = generateStarRating(review.rating)

  let caption = ""
  if (review.content && review.content.trim()) {
    caption = `${review.content}\n\n`
  }
  caption += `Rating: ${starRating}`

  if (review.firstName) {
    caption += `\n\n— ${review.firstName}`
  }

  console.log(
    "[v0] sendReviewToChannel - channelId:",
    channelId,
    "hasImage:",
    !!review.imageFileId,
    "caption:",
    caption,
  )

  if (review.imageFileId) {
    return await sendPhoto(channelId, review.imageFileId, caption)
  } else {
    return await sendMessage(channelId, caption)
  }
}

export function getReviewMenuButtons() {
  return {
    keyboard: [[{ text: "Submit Review ⌯⌲" }, { text: "See Reviews 𓁼" }], [{ text: "☚ Back" }]],
    resize_keyboard: true,
  }
}

export function getRatingButtons() {
  return {
    keyboard: [[{ text: "1" }, { text: "2" }, { text: "3" }, { text: "4" }, { text: "5" }], [{ text: "🜼 Cancel" }]],
    resize_keyboard: true,
  }
}
