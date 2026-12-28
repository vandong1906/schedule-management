import Swal from 'sweetalert2';
import { buttonVariants } from '@/components/ui/button';

export const isConfirmOpen = () => Swal.isVisible();

/**
 * SweetAlert yes/no popup. `target` must be the open dialog, if there is one: the dialog
 * blocks clicks and keyboard focus everywhere outside itself.
 */
export async function confirmDelete(title: string, target?: HTMLElement | null): Promise<boolean> {
  const result = await Swal.fire({
    title,
    text: "You can't undo this.",
    icon: 'warning',
    target: target ?? document.body,
    width: '34rem',
    heightAuto: false,
    scrollbarPadding: false,
    showCancelButton: true,
    reverseButtons: true,
    focusCancel: true,
    confirmButtonText: 'Yes, delete it',
    cancelButtonText: 'Keep it',
    buttonsStyling: false,
    customClass: {
      popup: 'task-confirm',
      actions: 'gap-3',
      confirmButton: buttonVariants({ variant: 'destructive', className: 'h-11 px-6 text-base' }),
      cancelButton: buttonVariants({ variant: 'outline', className: 'h-11 px-6 text-base' }),
    },
  });
  return result.isConfirmed;
}
