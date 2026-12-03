import UserAxios from '#inertia/library/axios/system/user_axios'
import { handleFormError } from '#inertia/library/helpers/form_error'
import { type Data } from '@generated/data'
import { App, Form } from 'antd'
import { useState } from 'react'
import { ButtonGroupAddComponent, formColLayout, InputComponent } from 'sti-antd-package'

type FormInput = {
  password: string
  passwordConfirmation: string
}

type Props = {
  user: Data.System.User
}

export default function UserPasswordTab({ user }: Props) {
  const { message } = App.useApp()
  const [form] = Form.useForm<FormInput>()
  const [loading, setLoading] = useState(false)

  const userAxios = new UserAxios()

  const formSubmit = ({ password }: FormInput) => {
    setLoading(true)

    userAxios
      .changePassword(user.encryptionId, password)
      .then((response) => {
        message.success(response.data.message)
        form.resetFields()
      })
      .catch((error) => handleFormError(error, form, message))
      .finally(() => setLoading(false))
  }

  return (
    <Form {...formColLayout.default} form={form} onFinish={formSubmit}>
      <InputComponent password label="Password" name="password" required ruleMin={8} ruleMax={32} />
      <InputComponent
        password
        label="Password Confirmation"
        name="passwordConfirmation"
        required
        rules={[
          { required: true },
          ({ getFieldValue }) => ({
            validator: (_, value) =>
              !value || value === getFieldValue('password')
                ? Promise.resolve()
                : Promise.reject(new Error('The passwords do not match')),
          }),
        ]}
      />
      <ButtonGroupAddComponent
        showTextbutton
        formColLayout={formColLayout.default}
        onBack={() => window.history.back()}
        loading={loading}
      />
    </Form>
  )
}
