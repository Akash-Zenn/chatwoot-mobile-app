import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import MailScreen from '@/screens/mail/MailScreen';

export type MailStackParamList = {
  MailScreen: undefined;
};

const Stack = createNativeStackNavigator<MailStackParamList>();

export const MailStack = () => {
  return (
    <Stack.Navigator initialRouteName="MailScreen">
      <Stack.Screen options={{ headerShown: false }} name="MailScreen" component={MailScreen} />
    </Stack.Navigator>
  );
};
