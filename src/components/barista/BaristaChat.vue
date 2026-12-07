<template>
  <div class="barista-chat">
    <BaristaChatPanel
      :filters="simplifiedFilters"
      :initial-prompt="initialPrompt"
      :messages="displayedMessages"
      :isLoading="isWorking"
      @submit="handleMessageSubmit"
      @updateHeight="handleUpdateHeight"
    >
    </BaristaChatPanel>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import BaristaChatPanel from './BaristaChatPanel.vue'
import {
  type ChatMessage,
  type BaristaMessageItem,
  isAIMessage,
  isHumanMessage,
  isToolMessage,
  isErrorMessage,
  BaristaRequest
} from '@/services/types/barista'
import { useBaristaStore } from '@/stores/barista'
import type { Filter } from '@/models'
import { computed } from 'vue'
import { SupportedFiltersByContext } from '@/logic/filters'
import { ExtraContentSeparator } from '@/logic/barista'
import { includes } from '@/util/fn.js'

// Barista store for socket messages
const baristaStore = useBaristaStore()
const isWorking = computed(() => baristaStore.isWorking)
const props = withDefaults(
  defineProps<{
    filters?: Filter[]
    initialPrompt?: string
  }>(),
  {
    filters: () => []
  }
)

const simplifiedFilters = computed(() => {
  return props.filters
    ?.filter(
      f => includes(SupportedFiltersByContext.search, f.type) && f.type !== 'hasTextContents'
    )
    .map(
      f =>
        ({
          type: f.type,
          context: f.context,
          op: f.op,
          q: f.q
        }) satisfies Filter
    )
})

const emit = defineEmits<{
  (e: 'suggestFilters', searchFilters: Filter[]): void
  (e: 'submit', request: BaristaRequest): void
  (e: 'updateHeight', height: number): void
}>()

// Convert barista socket message to chat message format
const convertBaristaMessageToChat = (
  message: BaristaMessageItem,
  timestamp: Date
): ChatMessage | undefined => {
  const [messageContent, additionalContent] = message.content.split(ExtraContentSeparator, 2)

  if (isHumanMessage(message)) {
    return {
      content: messageContent,
      additionalContent: additionalContent,
      timestamp,
      type: 'user'
    }
  }

  if (isAIMessage(message)) {
    const toolCallNamesAndIds = message.toolCalls
      ?.map(tc => {
        // hide response formatting tool call. It always comes last and is not relevant to show to users
        if (
          typeof tc === 'object' &&
          tc !== null &&
          'name' in tc &&
          tc['name'] != 'BaristaFormattedResponse'
        ) {
          return [String(tc.name), String(tc['id'])]
        }
        return ['unknown', undefined]
      })
      ?.filter(([name, id]) => name !== 'unknown' && id != null)

    const sr = message.structuredResponse
    const structuredContent =
      sr?.assistantClarification ?? sr?.impressoHelp ?? sr?.searchQuerySummary

    const toolCallNames: string[] | undefined = Array.isArray(toolCallNamesAndIds)
      ? toolCallNamesAndIds.map(([name]) => name)
      : undefined
    const toolCallIds = Array.isArray(toolCallNamesAndIds)
      ? toolCallNamesAndIds.map(([_, id]) => id)
      : undefined

    return {
      content: structuredContent ?? message.content,
      timestamp,
      type: 'system',
      reasoning: message.reasoningContent ?? undefined,
      toolCalls: toolCallNames?.length ? toolCallNames : undefined,
      toolCallIds: toolCallIds?.length ? toolCallIds : undefined,
      structuredResponse: sr ?? undefined,
      searchQuerySteps: sr?.searchQuerySteps ?? undefined
    }
  }

  if (isToolMessage(message)) {
    const sr = message.structuredResponse
    const structuredContent =
      sr?.assistantClarification ?? sr?.impressoHelp ?? sr?.searchQuerySummary

    const toolCallId = message.toolCallId

    return {
      content: structuredContent ?? `[${message.name}] ${message.content}`,
      timestamp,
      type: 'tool',
      structuredResponse: sr ?? undefined,
      searchQuerySteps: sr?.searchQuerySteps ?? undefined,
      toolCallIds: toolCallId ? [toolCallId] : undefined
    }
  }

  if (isErrorMessage(message)) {
    return {
      content: message.content || 'An error occurred.',
      timestamp,
      type: 'error'
    }
  }

  return undefined
}

// State for messages
const messages = ref<ChatMessage[]>([])

const defaultWelcomeMessages: ChatMessage[] = [
  {
    content:
      'Hi there! Barista is designed to assist users in building search filters. It suggests improvements to queries, such as adjusting keywords, modifying entity identifiers, or expanding search criteria. Barista can also answer questions about the FAQ, explain available features, and help users make better use of the Impresso Web App. Another important feature is query summarization to help users refine their research strategy.',
    timestamp: new Date(),
    type: 'system'
  },
  {
    content:
      'Examples of prompts:\n\n- Find articles about feminism in Asia in the early twentieth century;\n- Find advertisements about the Olympic games in german only;\n- Find articles published during the WWI on scientific experimentations in North America',
    timestamp: new Date(),
    type: 'system'
  }
]

const displayedMessages = computed<ChatMessage[]>(() => {
  if (messages.value.length > 0) {
    return messages.value
  }
  return defaultWelcomeMessages
})

// Handler for sending messages
const handleMessageSubmit = async (request: BaristaRequest) => {
  if (!request.message.trim()) return
  if (!request.sessionId) {
    throw new Error('Session ID is required to send a message to Barista.')
  }

  try {
    await baristaStore.sendMessage(request)
    emit('submit', request)
  } catch (error) {
    console.error(
      'Error sending message to barista service:',
      error.name,
      error.type,
      error.message
    )
  }
}

const handleUpdateHeight = (height: number) => {
  console.debug('[BaristaChat] Chat height updated:', height)
  emit('updateHeight', height)
}

function rebuildMessages() {
  messages.value = baristaStore.messages
    .map(msg => convertBaristaMessageToChat(msg.message, msg.timestamp))
    .filter((msg): msg is ChatMessage => msg != null)
}

watch(
  () => baristaStore.sessionId,
  () => rebuildMessages()
)

// Watch for new socket messages and add them to the chat
watch(
  () => baristaStore.latestMessage,
  newMessage => {
    if (newMessage) {
      console.debug('[BaristaChat] new message received. Adding to chat panel:', newMessage)

      const chatMessage = convertBaristaMessageToChat(newMessage.message, newMessage.timestamp)
      if (chatMessage != null) {
        messages.value.push(chatMessage)
      }

      const suggestedFilters: Filter[] = messages.value.reduce((acc: Filter[], msg) => {
        if (Array.isArray(msg?.structuredResponse?.searchQuery?.filters)) {
          acc = msg.structuredResponse.searchQuery.filters as Filter[]
        }
        return acc
      }, [])

      if (suggestedFilters.length > 0) {
        console.log('[BaristaChat] Emitting search with suggested filters:', suggestedFilters)
        emit('suggestFilters', suggestedFilters)
      }
    } else {
      console.debug(
        "[BaristaChat] Undefined message received from barista store, let's reset chat."
      )
      messages.value = []
    }
  }
)

onMounted(() => {
  if (baristaStore.messages.length) {
    console.debug(
      '[BaristaChat] Initializing chat with existing messages from store.',
      baristaStore.messages.length
    )
    rebuildMessages()
  }
})
</script>
