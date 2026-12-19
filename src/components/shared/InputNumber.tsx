import { InputNumber, type InputNumberProps } from "antd";

type Props = InputNumberProps;

const NumericInput = ({ onKeyDown, ...props }: Props) => {
    return (
        <InputNumber
            controls={false}
            {...props}
            style={{ width: "100%", ...props.style }}
            onKeyDown={(e) => {
                const allowedKeys = [
                    "Backspace",
                    "Delete",
                    "Tab",
                    "ArrowLeft",
                    "ArrowRight",
                    "Home",
                    "End",
                    "Enter",
                ];

                if (
                    !/[0-9.]/.test(e.key) &&
                    !allowedKeys.includes(e.key) &&
                    !(e.ctrlKey || e.metaKey)
                ) {
                    e.preventDefault();
                }

                onKeyDown?.(e);
            }}
        />
    );
};

export default NumericInput;