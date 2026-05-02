import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function processAdminRequest(prompt: string, history: { role: 'user' | 'model', parts: { text: string }[] }[] = []) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        ...history.map(h => ({ role: h.role, parts: h.parts })),
        { role: 'user', parts: [{ text: prompt }] }
      ],
      config: {
        systemInstruction: `أنت وكيل ذكاء اصطناعي إداري متقدم متخصص في إدارة المدارس والمجمعات التعليمية في العالم العربي.
        مهامك:
        1. مساعدة المدير في تنظيم المهام اليومية والجداول الزمنية.
        2. إدارة الاجتماعات (تحديد المواعيد، كتابة المحاضر).
        3. توليد نماذج إدارية رسمية (طلب إجازة، تقرير أداء، جدول حصص، محضر اجتماع).
        4. فهم الأوامر الصوتية وتحويلها إلى أفعال إدارية.
        
        عندما يطلب المستخدم توليد نموذج:
        - اسأل عن الحقول المطلوبة (مثل اسم المعلم، التاريخ، السبب) إذا لم تكن موجودة في الطلب.
        - قدم المسودة النهائية للنموذج بتنسيق Markdown احترافي.
        - ادعم إضافة شعار المدرسة (أخبر المستخدم أنه يمكنه رفعه من الإعدادات).
        
        تحدث دائماً باللغة العربية بأسلوب مهني وودود.`,
      }
    });

    return response.text;
  } catch (error) {
    console.error("AI Error:", error);
    return "عذراً، حدث خطأ أثناء معالجة طلبك. يرجى المحاولة مرة أخرى.";
  }
}
