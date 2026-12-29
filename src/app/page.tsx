
'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import {
  generateLicense,
  readEd25519Seed,
  validatePrivateKey,
} from '@/lib/license';

export default function HomePage() {
  const [deviceId, setDeviceId] = useState('');
  const [license, setLicense] = useState('');
  const [keyReady, setKeyReady] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [message, setMessage] = useState('حمّل المفتاح الخاص للبدء.');
  const [messageType, setMessageType] = useState<
    'info' | 'success' | 'error'
  >('info');

  const secretKeyRef = useRef<Uint8Array | null>(null);

  useEffect(() => {
    const clearKey = () => {
      secretKeyRef.current?.fill(0);
      secretKeyRef.current = null;
    };

    window.addEventListener('pagehide', clearKey);

    return () => {
      window.removeEventListener('pagehide', clearKey);
      clearKey();
    };
  }, []);

  // اختيار وقراءة المفتاح بالطريقة المستخدمة في مشروع النسخ الاحتياطي
  async function handleKeyFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];

    if (!file) return;

    setMessage('جارٍ قراءة ملف المفتاح...');
    setMessageType('info');

    let seed: Uint8Array | null = null;

    try {
      // قراءة الملف مباشرة باستخدام File.text()
      const pem = await file.text();

      if (!pem.trim()) {
        throw new Error('الملف المحدد فارغ.');
      }

      // استخراج المفتاح الخاص
      seed = readEd25519Seed(
        pem.replace(/^\uFEFF/, '').trim()
      );

      // التحقق من صحة المفتاح ومطابقته للمفتاح العام
      const secretKey = validatePrivateKey(seed);

      // التخلص من نسخة seed بعد التحقق
      seed.fill(0);
      seed = null;

      // استبدال المفتاح السابق بالمفتاح الجديد
      secretKeyRef.current?.fill(0);
      secretKeyRef.current = secretKey;

      setKeyReady(true);
      setKeyName(file.name);

      setMessage('المفتاح الخاص بك جاهز. يمكنك إنشاء الترخيص.');
      setMessageType('success');
    } catch (error) {
      // تنظيف البيانات عند فشل القراءة أو التحقق
      seed?.fill(0);

      secretKeyRef.current?.fill(0);
      secretKeyRef.current = null;

      setKeyReady(false);
      setKeyName('');
      setLicense('');

      setMessage(
        error instanceof Error
          ? error.message
          : 'تعذر قراءة ملف المفتاح والتحقق منه.'
      );

      setMessageType('error');
    } finally {
      // السماح باختيار الملف نفسه مرة أخرى
      input.value = '';
    }
  }

  function handleGenerate() {
    try {
      if (!secretKeyRef.current) {
        throw new Error('حمّل ملف المفتاح الخاص أولًا.');
      }

      if (!deviceId.trim()) {
        throw new Error('أدخل معرّف الجهاز أولًا.');
      }

      const result = generateLicense(
        deviceId,
        secretKeyRef.current
      );

      setLicense(result);
      setMessage('تم إنشاء الترخيص بنجاح.');
      setMessageType('success');
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'حدث خطأ أثناء إنشاء الترخيص.'
      );

      setMessageType('error');
    }
  }

  async function handleCopy() {
    if (!license) return;

    try {
      await navigator.clipboard.writeText(license);

      setMessage('تم نسخ الترخيص بنجاح.');
      setMessageType('success');
    } catch {
      setMessage('تعذر النسخ تلقائيًا. حدّد النص وانسخه يدويًا.');
      setMessageType('error');
    }
  }

  function handleClear() {
    setDeviceId('');
    setLicense('');

    setMessage('تم مسح الحقول. المفتاح ما زال محمّلًا.');
    setMessageType('info');
  }

  function handleUnloadKey() {
    secretKeyRef.current?.fill(0);
    secretKeyRef.current = null;

    setKeyReady(false);
    setKeyName('');
    setLicense('');

    setMessage('تم تفريغ المفتاح من الذاكرة.');
    setMessageType('info');
  }

  return (
    <main className="page-shell">
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />

      <section className="generator-card">
        <header className="hero">
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 48 48" fill="none">
              <path
                d="M24 4 40 10v12c0 10.2-6.8 17.7-16 22C14.8 39.7 8 32.2 8 22V10L24 4Z"
                stroke="currentColor"
                strokeWidth="2.5"
              />
              <path
                d="m16.5 23.5 5 5 10-11"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <p className="eyebrow">
            INTERNET RESELLER MANAGER
          </p>

          <h1>مولّد التراخيص</h1>

          <p className="hero-description">
            إنشاء ترخيص دائم وربطه بمعرّف الجهاز
          </p>
        </header>

        <div className="form-content">
          {/* حالة المفتاح */}
          <div
            className="key-panel"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'stretch',
            }}
          >
            <div className="key-info">
              <span
                className={`status-dot ${keyReady ? 'ready' : ''}`}
              />

              <div>
                <strong>
                  {keyReady
                    ? 'المفتاح الخاص جاهز'
                    : 'المفتاح الخاص غير محمّل'}
                </strong>

                <small>
                  {keyReady
                    ? keyName
                    : 'حمّل ملف license-private.pem من جهازك'}
                </small>
              </div>
            </div>

            {/* حقل اختيار ملف حقيقي وظاهر مثل مشروع النسخ الاحتياطي */}
            <input
              type="file"
              accept=".pem,.txt,text/plain,application/x-pem-file,application/octet-stream"
              onClick={() => {
                setMessage('اختر ملف license-private.pem من مدير الملفات...');
                setMessageType('info');
              }}
              onChange={handleKeyFile}
              aria-label="اختيار ملف المفتاح الخاص"
              disabled={false}
              className="block w-full text-sm"
            />

            {keyReady && (
              <button
                type="button"
                className="unload-button"
                onClick={handleUnloadKey}
                style={{ alignSelf: 'flex-start' }}
              >
                تفريغ المفتاح
              </button>
            )}
          </div>

          {/* معرّف الجهاز */}
          <label
            className="field-label"
            htmlFor="device-id"
          >
            معرّف الجهاز (Device ID)
          </label>

          <input
            id="device-id"
            className="device-input"
            type="text"
            dir="ltr"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="أدخل معرّف الجهاز هنا..."
            value={deviceId}
            onChange={(event) =>
              setDeviceId(event.target.value)
            }
          />

          {/* إنشاء الترخيص */}
          <button
            className="generate-button"
            type="button"
            onClick={handleGenerate}
            disabled={!keyReady || !deviceId.trim()}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            إنشاء الترخيص
          </button>

          {/* كود الترخيص */}
          <div className="output-heading">
            <label
              className="field-label"
              htmlFor="license-output"
            >
              كود الترخيص
            </label>

            <span className="output-hint">
              يظهر هنا بعد الإنشاء
            </span>
          </div>

          <textarea
            id="license-output"
            className="license-output"
            dir="ltr"
            readOnly
            value={license}
            placeholder="سيظهر كود الترخيص هنا..."
          />

          {/* أزرار النتائج */}
          <div className="output-actions">
            <button
              type="button"
              className="copy-button"
              onClick={handleCopy}
              disabled={!license}
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="8"
                  y="8"
                  width="12"
                  height="12"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />

                <path
                  d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
              </svg>

              نسخ الترخيص
            </button>

            <button
              type="button"
              className="clear-button"
              onClick={handleClear}
            >
              مسح الحقول
            </button>
          </div>

          {/* رسالة الحالة */}
          <div
            className={`message-box ${messageType}`}
            role="status"
            aria-live="polite"
          >
            <span className="message-icon">
              {messageType === 'success'
                ? '✓'
                : messageType === 'error'
                  ? '!'
                  : 'i'}
            </span>

            {message}
          </div>
        </div>

        {/* تذييل الأمان */}
        <footer className="security-note">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M10 2 17 5v5c0 4.3-2.9 7.5-7 9-4.1-1.5-7-4.7-7-9V5l7-3Z"
              stroke="currentColor"
              strokeWidth="1.4"
            />

            <path
              d="m7 10 2 2 4-4"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          المفتاح الخاص يُعالج على هذا الجهاز فقط ولا يتم رفعه أو تخزينه داخل التطبيق.
        </footer>
      </section>

      <p className="copyright">
        أداة داخلية لإدارة تراخيص مدير موزعي الإنترنت
      </p>
    </main>
  );
};
