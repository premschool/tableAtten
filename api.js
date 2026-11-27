function createApiClient(onSuccess, onFailure) {
  return new Proxy({}, {
    get(target, action) {
      if (action === 'withSuccessHandler') return handler => createApiClient(handler, onFailure);
      if (action === 'withFailureHandler') return handler => createApiClient(onSuccess, handler);
      return async (...args) => {
        let payload;
        try {
          const response = await fetch(SCHOOL_API_URL, {
            method: 'POST',
            headers: {'Content-Type': 'text/plain;charset=UTF-8'},
            body: JSON.stringify({action, args})
          });
          if (!response.ok) throw new Error('เชื่อมต่อ API ไม่สำเร็จ (HTTP ' + response.status + ')');
          try { payload = await response.json(); }
          catch { throw new Error('API ไม่ได้ส่ง JSON กรุณาตรวจ URL เวอร์ชัน deployment และสิทธิ์เข้าถึง'); }
          if (!payload.ok) throw new Error(payload.message || 'API ไม่รองรับคำขอนี้');
        } catch (error) {
          if (onFailure) onFailure(error);
          else { hideLoading(); Swal.fire('เชื่อมต่อไม่สำเร็จ', error.message, 'error'); }
          return;
        }
        if (onSuccess) onSuccess(payload.data);
      };
    }
  });
}
const schoolApi = createApiClient();
