// Telegram Bot Webhook Handler
// Processes all incoming messages, commands, and callbacks from Telegram

import { type NextRequest, NextResponse } from "next/server"
import {
  getRedis,
  updateUser,
  getUser,
  createUser, // Added missing createUser import
  sendMessage,
  sendPhoto,
  deleteMessage,
  trackMessageToDelete,
  deleteTrackedMessages,
  getAdminMainMenu,
  getUserMainMenu,
  getCreateProductButtons,
  sendAnimatedProgressBar,
  createProduct,
  getProduct,
  getAllProducts,
  deleteProduct,
  getBotWelcomeSettingsDirect,
  getBuyProductButtons,
  getDeleteProductButtons,
  getUnblockUserButtons,
  createSupportTicket,
  closeSupportTicket,
  getInlinePaymentAdminButtons,
  createPaymentProof,
  getBlockedUsers,
  blockUser,
  unblockUser,
  getRatingButtons,
  addTicketMessage,
  getInlineSupportAdminButtons,
  getSupportTicketButtons,
  getWaitingForProofButtons,
  createReview,
  sendReviewToChannel,
  generateStarRating,
  getCryptoSelectionButtons,
  getCryptoAddress,
  getReviewMenuButtons,
  getAdminReplyButtons,
  getBackButton,
} from "@/lib/telegram-bot"

const ADMIN_USER_IDS = (process.env.TELEGRAM_ADMIN_IDS || "").split(",").filter(Boolean)

function isAdmin(userId: string): boolean {
  return ADMIN_USER_IDS.includes(userId)
}

function getProductsPageUrl(): string {
  const baseUrl = process.env.VERCEL_URL
  if (baseUrl) {
    const url = baseUrl.startsWith("http") ? baseUrl : `https://${baseUrl}`
    return `${url}/products`
  }
  return "https://your-site.vercel.app/products"
}

async function processUpdate(update: any) {
  console.log("[v0] Received update:", JSON.stringify(update, null, 2))

  if (update.callback_query) {
    console.log("[v0] Processing callback query")
    return await handleCallbackQuery(update.callback_query)
  }

  if (update.message) {
    console.log("[v0] Processing message")
    return await handleMessage(update.message)
  }

  console.log("[v0] Unknown update type")
}

async function handleMessage(message: any) {
  const chatId = message.chat.id.toString()
  const userId = message.from.id.toString()
  const username = message.from.username
  const firstName = message.from.first_name
  const text = message.text || ""
  const messageId = message.message_id

  console.log("[v0] Message from userId:", userId, "text:", text, "isAdmin:", isAdmin(userId))

  let user = await getUser(userId)
  if (!user) {
    const role = isAdmin(userId) ? "Admin" : "User"
    user = await createUser(userId, username, role, firstName)
    console.log("[v0] Created new user:", userId, "role:", role)
  } else if (isAdmin(userId) && user.role !== "Admin") {
    await updateUser(userId, { role: "Admin" })
    user.role = "Admin"
    console.log("[v0] Updated user to Admin:", userId)
  }

  console.log("[v0] User state:", user.currentState, "role:", user.role)

  if (user.status === "Blocked" && text !== "∆ Support" && user.currentState !== "SupportMode") {
    console.log("[v0] User is blocked:", userId)
    await sendMessage(chatId, "Your account has been blocked. You can only access Support to resolve this issue.", {
      keyboard: [[{ text: "∆ Support" }]],
      resize_keyboard: true,
    })
    return
  }

  if (text.startsWith("/start")) {
    console.log("[v0] Handling /start command")
    return await handleStartCommand(chatId, userId, user, text, messageId)
  }

  if (message.photo) {
    console.log("[v0] Handling photo message")
    return await handlePhoto(chatId, userId, user, message.photo, message.caption, messageId)
  }

  // These buttons need to be checked BEFORE routing to handleUserState
  if (text === "✔ Create" && user.role === "Admin" && user.currentState === "CreatingProduct_Confirm") {
    console.log("[v0] Product creation confirmed - proceeding")
    return await handleProductCreation(chatId, userId, user, messageId)
  }

  if (text === "☚ Back") {
    console.log("[v0] Back button pressed - returning to main menu")
    await deleteTrackedMessages(userId)
    try {
      await deleteMessage(chatId, messageId)
    } catch {
      // Ignore
    }
    const mainMenu = user.role === "Admin" ? getAdminMainMenu() : getUserMainMenu(userId)
    const msg = await sendMessage(chatId, "Main menu:", mainMenu)
    await trackMessageToDelete(userId, msg.message_id, chatId)
    await updateUser(userId, { currentState: "Idle", metadata: {} })
    return
  }

  if (user.currentState !== "Idle") {
    console.log("[v0] Handling user state:", user.currentState)
    return await handleUserState(chatId, userId, user, text, messageId)
  }

  console.log("[v0] Handling menu button:", text)
  return await handleMenuButton(chatId, userId, user, text, messageId)
}

async function handleProductCreation(chatId: string, userId: string, user: any, messageId: number) {
  await deleteTrackedMessages(userId)
  try {
    await deleteMessage(chatId, messageId)
  } catch {
    // Ignore
  }

  const details = user.metadata?.productDetails
  const price = user.metadata?.productPrice

  console.log("[v0] Creating product - details:", details, "price:", price)

  // Validate metadata exists
  if (!details || !price) {
    console.log("[v0] Product data missing")
    const msg = await sendMessage(
      chatId,
      "Product data missing. Please start product creation again.",
      getAdminMainMenu(),
    )
    await trackMessageToDelete(userId, msg.message_id, chatId)
    await updateUser(userId, { currentState: "Idle", metadata: {} })
    return
  }

  // Check if Redis is available
  const redis = getRedis()
  if (!redis) {
    console.log("[v0] Redis unavailable")
    const msg = await sendMessage(
      chatId,
      "Database connection unavailable. Product cannot be created at this time. Please try again later.",
      getAdminMainMenu(),
    )
    await trackMessageToDelete(userId, msg.message_id, chatId)
    await updateUser(userId, { currentState: "Idle", metadata: {} })
    return
  }

  try {
    const loadingMsg = await sendAnimatedProgressBar(chatId, {
      totalSteps: 6,
      delayMs: 700,
      startText: "Creating product...",
      completeText: "Product created!",
    })
    await deleteMessage(chatId, loadingMsg.message_id)

    const product = await createProduct(details, details, price, userId)
    console.log("[v0] Product created successfully:", product.id)

    const msg = await sendMessage(
      chatId,
      `✅ *Product Created*\n\n*ID:* \`${product.id}\`\n*Details:* ${product.details}\n*Price:* $${product.price}\n\n*Link:* \`${product.deepLink}\``,
      getAdminMainMenu(),
    )
    await trackMessageToDelete(userId, msg.message_id, chatId)
    await updateUser(userId, { currentState: "Idle", metadata: {} })
  } catch (error) {
    console.error("[v0] Error creating product:", error)
    const msg = await sendMessage(
      chatId,
      `Error creating product: ${error instanceof Error ? error.message : "Unknown error"}. Please try again.`,
      getAdminMainMenu(),
    )
    await trackMessageToDelete(userId, msg.message_id, chatId)
    await updateUser(userId, { currentState: "Idle", metadata: {} })
  }
}

async function handleCallbackQuery(callbackQuery: any) {
  const chatId = callbackQuery.message.chat.id.toString()
  const userId = callbackQuery.from.id.toString()
  const data = callbackQuery.data

  console.log("[v0] Callback query - data:", data, "userId:", userId)

  try {
    await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callback_query_id: callbackQuery.id,
      }),
    })
  } catch (error) {
    console.error("[v0] Error answering callback query:", error)
  }

  if (data.startsWith("reply:")) {
    const targetUserId = data.split(":")[1]
    console.log("[v0] Admin entering reply mode for user:", targetUserId)
    await updateUser(userId, {
      currentState: "AdminReplyMode",
      metadata: { replyToUser: targetUserId },
    })
    await sendMessage(
      chatId,
      "You are now in reply mode. Send your message to reply to the user.",
      getAdminReplyButtons(),
    )
  } else if (data.startsWith("block:")) {
    const targetUserId = data.split(":")[1]
    console.log("[v0] Blocking user:", targetUserId)
    await blockUser(targetUserId)
    await sendMessage(chatId, `User ${targetUserId} has been blocked.`)
    await sendMessage(targetUserId, "Your account has been blocked by an administrator.")
  } else if (data.startsWith("end_session:")) {
    const targetUserId = data.split(":")[1]
    console.log("[v0] Ending session for user:", targetUserId)
    await closeSupportTicket(targetUserId)
    await updateUser(targetUserId, { currentState: "Idle" })
    await sendMessage(chatId, `Support session with user ${targetUserId} has been ended.`)
    await sendMessage(
      targetUserId,
      "Support session ended by the administrator. Thank you for contacting us!",
      getUserMainMenu(),
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const update = await request.json()
    console.log("[v0] Webhook POST received")
    await processUpdate(update)
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[v0] Webhook error:", error)
    return NextResponse.json({ ok: false, error: String(error) }, { status: 500 })
  }
}

async function handleStartCommand(chatId: string, userId: string, user: any, text: string, messageId: number) {
  const args = text.split(" ")

  await deleteTrackedMessages(userId)

  try {
    await deleteMessage(chatId, messageId)
  } catch {
    // Ignore
  }

  const welcomeSettings = await getBotWelcomeSettingsDirect()
  const telegramChannelUrl = process.env.TELEGRAM_CHANNEL_LINK || "https://t.me/Scream_eShop"

  // Handle deep links (e.g., /start Product-M01)
  if (args.length > 1) {
    const productId = args[1]
    console.log("[v0] Deep link product:", productId)

    if (productId === "welcome") {
      if (user.role === "Admin") {
        const welcomeMessage =
          "*Welcome, Admin!*\n\nYou have access to admin controls. Use the menu below to manage products, view blocked users, and more."
        const msg = await sendMessage(chatId, welcomeMessage, getAdminMainMenu(userId))
        await trackMessageToDelete(userId, msg.message_id, chatId)
      } else {
        const welcomeMessage =
          welcomeSettings.welcomeMessage || "Welcome to Scream eShop!\n\nBrowse products and make secure purchases."

        if (welcomeSettings.welcomeImage) {
          console.log("[v0] Sending welcome image:", welcomeSettings.welcomeImage)
          const msg = await sendPhoto(chatId, welcomeSettings.welcomeImage, welcomeMessage, getUserMainMenu(userId))
          await trackMessageToDelete(userId, msg.message_id, chatId)
        } else {
          const msg = await sendMessage(chatId, `*${welcomeMessage}*`, getUserMainMenu(userId))
          await trackMessageToDelete(userId, msg.message_id, chatId)
        }
      }
      return
    }

    // Load product
    const product = await getProduct(productId)
    if (product) {
      const productMessage = `*Product: ${product.id}*\n\n*Details:* ${product.details}\n\n*Price:* $${product.price.replace("$", "")}`
      const msg = await sendMessage(chatId, productMessage, getBuyProductButtons())
      await trackMessageToDelete(userId, msg.message_id, chatId)
      await updateUser(userId, { metadata: { currentProduct: product.id } })
    } else {
      const msg = await sendMessage(chatId, "Product not found.", getUserMainMenu(userId))
      await trackMessageToDelete(userId, msg.message_id, chatId)
    }
    return
  }

  // Regular /start command
  if (user.role === "Admin") {
    const welcomeMessage = "*Welcome, Admin!*\n\nYou have access to admin controls."
    const msg = await sendMessage(chatId, welcomeMessage, getAdminMainMenu(userId))
    await trackMessageToDelete(userId, msg.message_id, chatId)
  } else {
    const welcomeMessage =
      welcomeSettings.welcomeMessage || "Welcome to Scream eShop!\n\nBrowse products and make secure purchases."

    if (welcomeSettings.welcomeImage) {
      console.log("[v0] Sending welcome image:", welcomeSettings.welcomeImage)
      const msg = await sendPhoto(chatId, welcomeSettings.welcomeImage, welcomeMessage, getUserMainMenu(userId))
      await trackMessageToDelete(userId, msg.message_id, chatId)
    } else {
      const msg = await sendMessage(chatId, `*${welcomeMessage}*`, getUserMainMenu(userId))
      await trackMessageToDelete(userId, msg.message_id, chatId)
    }
  }
}

async function handlePhoto(
  chatId: string,
  userId: string,
  user: any,
  photos: any[],
  caption: string | undefined,
  messageId: number,
) {
  console.log("[v0] handlePhoto - user state:", user.currentState, "caption:", caption)

  // Handle review image submission
  if (user.currentState === "SubmittingReview_Content") {
    await deleteTrackedMessages(userId)
    try {
      await deleteMessage(chatId, messageId)
    } catch {
      // Ignore
    }

    const photo = photos[photos.length - 1]
    const fileId = photo.file_id

    await updateUser(userId, {
      currentState: "SubmittingReview_Rating",
      metadata: { ...user.metadata, reviewImageId: fileId, reviewContent: caption || "" },
    })

    const ratingMsg = await sendMessage(
      chatId,
      "Image received! Now please select your star rating (1-5):",
      getRatingButtons(),
    )
    await trackMessageToDelete(userId, ratingMsg.message_id, chatId)
    return
  }

  // Existing payment proof handling code
  if (user.currentState !== "WaitingForPaymentProof") {
    const msg = await sendMessage(
      chatId,
      "Please start a purchase first before sending payment proof.",
      getUserMainMenu(userId),
    )
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  const photo = photos[photos.length - 1]
  const fileId = photo.file_id

  const currentProduct = user.metadata?.currentProduct
  if (!currentProduct) {
    const msg = await sendMessage(
      chatId,
      "No active product found. Please start a purchase first.",
      getUserMainMenu(userId),
    )
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  await deleteTrackedMessages(userId)

  const cryptoType = user.metadata?.selectedCrypto || "BTC"
  await createPaymentProof(userId, user.username, currentProduct, cryptoType, fileId)

  for (const adminId of ADMIN_USER_IDS) {
    await sendPhoto(
      adminId,
      fileId,
      `*New Payment Proof* from @${user.username || userId} for ${currentProduct}.`,
      getInlinePaymentAdminButtons(userId),
    )
  }

  const loadingMsg = await sendAnimatedProgressBar(chatId, {
    totalSteps: 8,
    delayMs: 800,
    startText: "Processing payment proof...",
    completeText: "Payment proof received!",
  })

  try {
    await deleteMessage(chatId, loadingMsg.message_id)
  } catch {
    // Ignore
  }

  const msg = await sendMessage(
    chatId,
    "*Payment Pending*\n\nYour payment proof has been received. You will receive the product once an Admin confirms the payment. Thank you!",
    getUserMainMenu(userId),
  )
  await trackMessageToDelete(userId, msg.message_id, chatId)

  await updateUser(userId, { currentState: "Idle", metadata: {} })
}

async function handleUserState(chatId: string, userId: string, user: any, text: string, messageId: number) {
  console.log("[v0] handleUserState - state:", user.currentState, "text:", text)

  // Handle "Stop Reply Mode" for both Admin and User reply modes
  if (text === "Stop Reply Mode" && (user.currentState === "AdminReplyMode" || user.currentState === "UserReplyMode")) {
    await deleteTrackedMessages(userId)
    try {
      await deleteMessage(chatId, messageId)
    } catch {
      // Ignore
    }
    await updateUser(userId, {
      currentState: "Idle",
      metadata: { ...user.metadata, replyToUser: undefined, replyToAdmin: undefined },
    })

    const mainMenu = user.role === "Admin" ? getAdminMainMenu() : getUserMainMenu()
    const msg = await sendMessage(chatId, "Main menu:", mainMenu)
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  if (
    text === "🜼 Cancel" &&
    (user.currentState === "SubmittingReview_Content" || user.currentState === "SubmittingReview_Rating")
  ) {
    await deleteTrackedMessages(userId)
    try {
      await deleteMessage(chatId, messageId)
    } catch {
      // Ignore
    }
    await updateUser(userId, { currentState: "Idle", metadata: {} })
    const msg = await sendMessage(chatId, "Main menu:", getUserMainMenu(userId))
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  switch (user.currentState) {
    case "CreatingProduct_Details":
      await deleteTrackedMessages(userId)
      try {
        await deleteMessage(chatId, messageId)
      } catch {
        // Ignore
      }

      await updateUser(userId, {
        currentState: "CreatingProduct_Price",
        metadata: { productDetails: text },
      })
      const detailMsg = await sendMessage(
        chatId,
        "Please enter the price for the product (e.g., 29.99):",
        getBackButton(),
      )
      await trackMessageToDelete(userId, detailMsg.message_id, chatId)
      break

    case "CreatingProduct_Price":
      await deleteTrackedMessages(userId)
      try {
        await deleteMessage(chatId, messageId)
      } catch {
        // Ignore
      }

      const details = user.metadata?.productDetails || ""
      await updateUser(userId, {
        currentState: "CreatingProduct_Confirm",
        metadata: { productDetails: details, productPrice: text.replace("$", "") },
      })
      const priceMsg = await sendMessage(
        chatId,
        `Ready to create product!\n\n*Details:* ${details}\n*Price:* $${text.replace("$", "")}`,
        getCreateProductButtons(),
      )
      await trackMessageToDelete(userId, priceMsg.message_id, chatId)
      break

    case "DeletingProduct":
      await deleteTrackedMessages(userId)
      try {
        await deleteMessage(chatId, messageId)
      } catch {
        // Ignore
      }

      const productToDelete = await getProduct(text)
      if (productToDelete) {
        const loadingMsg = await sendAnimatedProgressBar(chatId, {
          totalSteps: 6,
          delayMs: 800,
          startText: "Deleting product...",
          completeText: "Product deleted!",
        })
        await deleteMessage(chatId, loadingMsg.message_id)

        await deleteProduct(text)
        const mainMenu = user.role === "Admin" ? getAdminMainMenu() : getUserMainMenu(userId)
        const deleteMsg = await sendMessage(chatId, `*${text}* has been successfully deleted.`, mainMenu)
        await trackMessageToDelete(userId, deleteMsg.message_id, chatId)
      } else {
        const mainMenu = user.role === "Admin" ? getAdminMainMenu() : getUserMainMenu(userId)
        const notFoundMsg = await sendMessage(chatId, `Product *${text}* not found.`, mainMenu)
        await trackMessageToDelete(userId, notFoundMsg.message_id, chatId)
      }
      await updateUser(userId, { currentState: "Idle", metadata: {} })
      break

    case "UnblockingUser":
      await deleteTrackedMessages(userId)
      try {
        await deleteMessage(chatId, messageId)
      } catch {
        // Ignore
      }
      await unblockUser(text)
      const unblockMsg = await sendMessage(chatId, `User *${text}* has been unblocked.`, getAdminMainMenu())
      await trackMessageToDelete(userId, unblockMsg.message_id, chatId)

      const targetUser = await getUser(text)
      const targetMenu = targetUser?.role === "Admin" ? getAdminMainMenu() : getUserMainMenu()
      await sendMessage(
        text,
        "Hello! An administrator has unblocked your account. You can now use the bot.",
        targetMenu,
      )

      await updateUser(userId, { currentState: "Idle", metadata: {} })
      break

    case "SupportMode":
      if (text === "Close Ticket") {
        await deleteTrackedMessages(userId)
        try {
          await deleteMessage(chatId, messageId)
        } catch {
          // Ignore
        }

        const loadingMsgClose = await sendAnimatedProgressBar(chatId, {
          totalSteps: 8,
          delayMs: 800,
          startText: "Closing support session...",
          completeText: "Session closed!",
        })
        await deleteMessage(chatId, loadingMsgClose.message_id)

        await closeSupportTicket(userId)
        await updateUser(userId, { currentState: "Idle" })
        const closeMsg = await sendMessage(chatId, "Support session ended. Thank you!", getUserMainMenu(userId))
        await trackMessageToDelete(userId, closeMsg.message_id, chatId)
        return
      }

      console.log("[v0] Support mode - forwarding to admins:", ADMIN_USER_IDS)
      await addTicketMessage(userId, "User", text)

      for (const adminId of ADMIN_USER_IDS) {
        console.log("[v0] Sending support message to admin:", adminId)
        await sendMessage(
          adminId,
          `*Support Message* from @${user.username || userId}:\n\n${text}`,
          getInlineSupportAdminButtons(userId),
        )
      }
      break

    case "AdminReplyMode":
      await deleteTrackedMessages(userId)
      try {
        await deleteMessage(chatId, messageId)
      } catch {
        // Ignore
      }

      const targetUserId = user.metadata?.replyToUser
      console.log("[v0] Admin reply mode - target user:", targetUserId)
      if (targetUserId) {
        await sendMessage(targetUserId, `*Admin Reply:*\n\n${text}`, getSupportTicketButtons())
        await addTicketMessage(targetUserId, "Admin", text)
        const replyMsg = await sendMessage(chatId, "Reply sent!", getUserMainMenu(userId))
        await trackMessageToDelete(userId, replyMsg.message_id, chatId)
        await updateUser(userId, { currentState: "Idle", metadata: {} })
      }
      break

    case "WaitingForPaymentProof":
      if (text === "🜼 Cancel") {
        await deleteTrackedMessages(userId)

        const spamWarning = `⚠️ *IMPORTANT NOTICE* ⚠️

Please don't spam payment requests if you're not ready to complete the purchase.

Multiple cancellations may result in temporary restrictions.

Thank you for understanding!`

        const warningMsg = await sendMessage(chatId, spamWarning, getUserMainMenu(userId))
        await trackMessageToDelete(userId, warningMsg.message_id, chatId)

        await updateUser(userId, { currentState: "Idle", metadata: {} })
        return
      }

      const reminderMsg = await sendMessage(
        chatId,
        "Please send a screenshot of your payment proof.",
        getWaitingForProofButtons(),
      )
      await trackMessageToDelete(userId, reminderMsg.message_id, chatId)
      break

    case "SubmittingReview_Content":
      await deleteTrackedMessages(userId)
      try {
        await deleteMessage(chatId, messageId)
      } catch {
        // Ignore
      }

      await updateUser(userId, {
        currentState: "SubmittingReview_Rating",
        metadata: { ...user.metadata, reviewContent: text },
      })
      const ratingMsg = await sendMessage(chatId, "Please select your star rating (1-5):", getRatingButtons())
      await trackMessageToDelete(userId, ratingMsg.message_id, chatId)
      break

    case "SubmittingReview_Rating":
      await deleteTrackedMessages(userId)
      try {
        await deleteMessage(chatId, messageId)
      } catch {
        // Ignore
      }

      const ratingNum = Number.parseInt(text)
      if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        const invalidMsg = await sendMessage(chatId, "Please enter a number between 1 and 5:", getRatingButtons())
        await trackMessageToDelete(userId, invalidMsg.message_id, chatId)
        return
      }

      const reviewContent = user.metadata?.reviewContent || ""
      const reviewImageId = user.metadata?.reviewImageId

      const loadingMsg = await sendAnimatedProgressBar(chatId, {
        totalSteps: 8,
        delayMs: 800,
        startText: "Submitting review...",
        completeText: "Review submitted!",
      })
      await deleteMessage(chatId, loadingMsg.message_id)

      const review = await createReview(userId, user.firstName, reviewContent, ratingNum, reviewImageId)

      const reviewsChannelId = process.env.TELEGRAM_REVIEWS_CHANNEL_ID
      console.log("[v0] Attempting to send review to channel")
      console.log("[v0] Channel ID:", reviewsChannelId)
      console.log(
        "[v0] Review data:",
        JSON.stringify({
          id: review.id,
          userId: review.userId,
          hasImage: !!review.imageFileId,
          rating: review.rating,
        }),
      )

      if (!reviewsChannelId) {
        console.error("[v0] TELEGRAM_REVIEWS_CHANNEL_ID is not set in environment variables")
      } else if (reviewsChannelId) {
        try {
          console.log("[v0] Calling sendReviewToChannel...")
          const result = await sendReviewToChannel(reviewsChannelId, review)
          console.log("[v0] Review sent to channel successfully, message_id:", result.message_id)
        } catch (err) {
          console.error("[v0] Error sending review to channel:", err)
          console.error("[v0] Error details:", err instanceof Error ? err.message : String(err))
        }
      }

      const successMsg = await sendMessage(
        chatId,
        `Thank you for your review!\n\nYour Rating: ${generateStarRating(ratingNum)}`,
        getUserMainMenu(userId),
      )
      await trackMessageToDelete(userId, successMsg.message_id, chatId)

      await updateUser(userId, { currentState: "Idle", metadata: {} })
      break
  }
}

async function handleMenuButton(chatId: string, userId: string, user: any, text: string, messageId: number) {
  try {
    await deleteMessage(chatId, messageId)
  } catch {
    // Ignore
  }

  console.log("[v0] handleMenuButton - button:", text, "role:", user.role)

  // Admin buttons code
  if (user.role === "Admin") {
    if (text === "✚ Create Products") {
      await deleteTrackedMessages(userId)
      await updateUser(userId, { currentState: "CreatingProduct_Details", metadata: {} })
      const msg = await sendMessage(chatId, "Please enter the product details:", getBackButton())
      await trackMessageToDelete(userId, msg.message_id, chatId)
      return
    }

    if (text === "⌘ View Products") {
      await deleteTrackedMessages(userId)

      const loadingMsg = await sendAnimatedProgressBar(chatId, {
        totalSteps: 6,
        delayMs: 800,
        startText: "Loading products...",
        completeText: "Products loaded!",
      })
      await deleteMessage(chatId, loadingMsg.message_id)

      const products = await getAllProducts()

      if (products.length === 0) {
        const msg = await sendMessage(chatId, "No products created yet.", getAdminMainMenu(userId))
        await trackMessageToDelete(userId, msg.message_id, chatId)
      } else {
        let productsMessage = "*Products List*\n\n"
        products.forEach((product) => {
          productsMessage += `*${product.id}*\nPrice: $${product.price.replace("$", "")}\n[Deep Link](${product.deepLink})\n\n`
        })
        const msg = await sendMessage(chatId, productsMessage, getDeleteProductButtons())
        await trackMessageToDelete(userId, msg.message_id, chatId)
        await updateUser(userId, { currentState: "Idle", metadata: {} })
      }
      return
    }

    if (text === "✗ Delete Product") {
      await deleteTrackedMessages(userId)
      await updateUser(userId, { currentState: "DeletingProduct", metadata: {} })
      const msg = await sendMessage(
        chatId,
        "Please send the Product ID to delete (e.g., Product-M01):",
        getBackButton(),
      )
      await trackMessageToDelete(userId, msg.message_id, chatId)
      return
    }

    if (text === "☠ Blocked Users") {
      await deleteTrackedMessages(userId)

      const loadingMsg = await sendAnimatedProgressBar(chatId, {
        totalSteps: 6,
        delayMs: 800,
        startText: "Loading blocked users...",
        completeText: "Blocked users loaded!",
      })
      await deleteMessage(chatId, loadingMsg.message_id)

      const blockedUsers = await getBlockedUsers()
      if (blockedUsers.length === 0) {
        const msg = await sendMessage(chatId, "No blocked users.", getAdminMainMenu(userId))
        await trackMessageToDelete(userId, msg.message_id, chatId)
      } else {
        let blockedMessage = "*Blocked Users*\n\n"
        blockedUsers.forEach((uid) => {
          blockedMessage += `User ID: ${uid}\n`
        })
        const msg = await sendMessage(chatId, blockedMessage, getUnblockUserButtons())
        await trackMessageToDelete(userId, msg.message_id, chatId)
        await updateUser(userId, { currentState: "UnblockingUser" })
      }
      return
    }
  }

  if (text === "⌘ Visit Channel") {
    await deleteTrackedMessages(userId)
    const channelLink = process.env.TELEGRAM_CHANNEL_LINK || "https://t.me/YourChannelName"
    const msg = await sendMessage(
      chatId,
      `🌐 *Visit Our Channel*\n\nStay updated with the latest products and offers!`,
      {
        inline_keyboard: [[{ text: "Open Channel 📣", url: channelLink }]],
      },
    )
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  if (text === "∆ Support") {
    await deleteTrackedMessages(userId)

    const loadingMsg = await sendAnimatedProgressBar(chatId, {
      totalSteps: 6,
      delayMs: 800,
      startText: "Opening support session...",
      completeText: "Support session opened!",
    })
    await deleteMessage(chatId, loadingMsg.message_id)

    await createSupportTicket(userId, user.username)
    await updateUser(userId, { currentState: "SupportMode" })
    const msg = await sendMessage(
      chatId,
      "Hello! You are now in *Support Mode*.\n\nYour messages will be forwarded directly to an Admin. Type your message now.",
      getSupportTicketButtons(),
    )
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  if (text === "✦ FAQs") {
    await deleteTrackedMessages(userId)
    const msg = await sendMessage(
      chatId,
      "*Frequently Asked Questions*\n\nQ: How long does delivery take?\nA: Digital products are delivered instantly upon payment confirmation.\n\nQ: What if my payment fails?\nA: Contact support and we will assist you.\n\nQ: What payment methods do you accept?\nA: We accept BTC, ETH, LTC, and USDT-TRC20.",
      getBackButton(),
    )
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  if (text === "₿ Buy") {
    await deleteTrackedMessages(userId)
    const msg = await sendMessage(chatId, "Select your payment method:", getCryptoSelectionButtons())
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  const cryptoTypes = ["₿ BTC", "⟠ ETH", "Ł LTC", "Ŧ USDT-TRC20"]
  if (cryptoTypes.includes(text)) {
    await deleteTrackedMessages(userId)

    const cryptoMap: Record<string, "BTC" | "ETH" | "LTC" | "USDT-TRC20"> = {
      "₿ BTC": "BTC",
      "⟠ ETH": "ETH",
      "Ł LTC": "LTC",
      "Ŧ USDT-TRC20": "USDT-TRC20",
    }

    const selectedCrypto = cryptoMap[text]
    const address = getCryptoAddress(selectedCrypto)

    await updateUser(userId, {
      currentState: "WaitingForPaymentProof",
      metadata: { ...user.metadata, selectedCrypto },
    })

    const loadingMsg = await sendAnimatedProgressBar(chatId, {
      totalSteps: 8,
      delayMs: 800,
      startText: "Preparing payment details...",
      completeText: "Payment details ready!",
    })
    await deleteMessage(chatId, loadingMsg.message_id)

    const msg = await sendMessage(
      chatId,
      `Please send the exact amount to the address below.\n\n*${selectedCrypto} Address:*\n\`${address}\`\n\nSend a screenshot of your payment to the bot chat, then we will verify your payment.\n\nContact support for other payment options.`,
      getWaitingForProofButtons(),
    )
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  if (text === "🜼 Cancel") {
    await deleteTrackedMessages(userId)

    await sendMessage(
      chatId,
      "⚠️ *Warning*\n\nMisusing bot commands or leaving multiple unfinished transactions will get you banned from using the bot and flagged on telegram for spam.",
      {
        parse_mode: "Markdown",
      },
    )

    await updateUser(userId, { currentState: "Idle", metadata: {} })
    const msg = await sendMessage(chatId, "Main menu:", getUserMainMenu(userId))
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  if (text === "Reviews ✰") {
    await deleteTrackedMessages(userId)
    const msg = await sendMessage(
      chatId,
      "*Reviews*\n\nShare your experience or see what others are saying!",
      getReviewMenuButtons(),
    )
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  if (text === "Submit Review ⌯⌲") {
    await deleteTrackedMessages(userId)
    await updateUser(userId, { currentState: "SubmittingReview_Content", metadata: {} })
    const msg = await sendMessage(
      chatId,
      "Please enter your review message (you can also send an image with caption):",
      getBackButton(),
    )
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  if (text === "See Reviews 𓁼") {
    await deleteTrackedMessages(userId)

    const loadingMsg = await sendAnimatedProgressBar(chatId, {
      totalSteps: 6,
      delayMs: 800,
      startText: "Loading reviews...",
      completeText: "Reviews loaded!",
    })
    await deleteMessage(chatId, loadingMsg.message_id)

    const reviewsChannelLink = process.env.TELEGRAM_REVIEWS_CHANNEL_LINK || "https://t.me/YourReviewsChannel"
    const msg = await sendMessage(chatId, "*Customer Reviews*\n\nSee what our customers are saying about us!", {
      inline_keyboard: [[{ text: "View Reviews Channel", url: reviewsChannelLink }]],
    })
    await trackMessageToDelete(userId, msg.message_id, chatId)
    return
  }

  if (text === "Close Ticket") {
    await deleteTrackedMessages(userId)

    const loadingMsgClose = await sendAnimatedProgressBar(chatId, {
      totalSteps: 8,
      delayMs: 800,
      startText: "Closing support session...",
      completeText: "Session closed!",
    })
    await deleteMessage(chatId, loadingMsgClose.message_id)

    await closeSupportTicket(userId)
    await updateUser(userId, { currentState: "Idle" })
    const closeMsg = await sendMessage(chatId, "Support session ended. Thank you!", getUserMainMenu(userId))
    await trackMessageToDelete(userId, closeMsg.message_id, chatId)
    return
  }
}
