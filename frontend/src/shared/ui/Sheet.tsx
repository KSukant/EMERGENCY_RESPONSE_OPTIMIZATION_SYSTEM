import { Modal, type ModalProps } from './Modal';

export const Sheet = (props: ModalProps) => (
  <Modal
    {...props}
    placement="mx-auto mt-auto mb-0 w-full max-w-lg rounded-t-[14px] open:animate-[sheet-in_.25s_ease-out]"
  />
);
