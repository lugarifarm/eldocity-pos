// FILE: src/types/africastalking.d.ts
// TYPE DECLARATIONS FOR AFRICASTALKING MODULE

declare module 'africastalking' {
  interface ATCredentials {
    apiKey: string
    username: string
  }

  interface SMSOptions {
    to: string | string[]
    message: string
    from?: string
    bulkSMSMode?: number  // Deprecated - not accepted by API
    enqueue?: boolean  // API expects boolean, not number
    keyword?: string
    linkId?: string
    retryDurationInHours?: number
  }

  interface SMSResult {
    SMSMessageData: {
      Message: string
      Recipients: Array<{
        statusCode: number
        number: string
        status: string
        cost: string
        messageId: string
      }>
    }
  }

  interface SMSService {
    send(options: SMSOptions): Promise<SMSResult>
  }

  interface AfricasTalkingInstance {
    SMS: SMSService
  }

  interface AfricasTalkingConstructor {
    (credentials: ATCredentials): AfricasTalkingInstance
  }

  const AfricasTalking: AfricasTalkingConstructor

  export = AfricasTalking
}