import Swal from 'sweetalert2';

const BASE_THEME = {
  background: '#151d30',
  color: '#f1f5f9',
  confirmButtonColor: '#2563eb',
  cancelButtonColor: '#334155',
};

export function showWarning(title, text) {
  return Swal.fire({
    ...BASE_THEME,
    icon: 'warning',
    title,
    text,
    confirmButtonText: 'ตกลง',
  });
}

export function showError(title, text) {
  return Swal.fire({
    ...BASE_THEME,
    icon: 'error',
    title,
    text,
    confirmButtonColor: '#dc2626',
    confirmButtonText: 'ปิด',
  });
}

export function showSuccess(title, text) {
  return Swal.fire({
    ...BASE_THEME,
    icon: 'success',
    title,
    text,
    confirmButtonColor: '#059669',
    confirmButtonText: 'ตกลง',
  });
}

const Toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 2500,
  timerProgressBar: true,
  background: '#151d30',
  color: '#f1f5f9',
  didOpen: (toast) => {
    toast.onmouseenter = Swal.stopTimer;
    toast.onmouseleave = Swal.resumeTimer;
  },
});

export function showToast(title, icon = 'info') {
  return Toast.fire({ icon, title });
}

export async function confirmAction({ title, text, confirmText = 'ยืนยัน', cancelText = 'ยกเลิก' }) {
  const result = await Swal.fire({
    ...BASE_THEME,
    icon: 'question',
    title,
    text,
    showCancelButton: true,
    confirmButtonColor: '#d97706',
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
  });
  return result.isConfirmed;
}
