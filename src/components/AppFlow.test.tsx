import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App';

describe('Nestora UI Flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('validates empty and invalid login inputs before allowing dashboard access', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByText('Teknolojiyi görünmez kıl, yaşamı kolaylaştır.')
    ).toBeInTheDocument();

    const emailInput = screen.getByLabelText(/e-posta adresi/i) as HTMLInputElement;
    const passwordInput = screen.getByLabelText(/şifre/i) as HTMLInputElement;
    const submitBtn = screen.getByRole('button', { name: /giriş yap/i });

    await user.clear(emailInput);
    await user.clear(passwordInput);
    await user.click(submitBtn);

    expect(screen.getByRole('alert')).toHaveTextContent('Lütfen e-posta adresinizi girin.');

    await user.type(emailInput, 'gecersiz-email');
    await user.type(passwordInput, '123456');
    await user.click(submitBtn);

    expect(screen.getByRole('alert')).toHaveTextContent('Lütfen geçerli bir e-posta adresi girin.');

    await user.clear(emailInput);
    await user.clear(passwordInput);
    await user.type(emailInput, 'ahmet@nestora.tr');
    await user.click(submitBtn);

    expect(screen.getByRole('alert')).toHaveTextContent('Lütfen şifrenizi girin.');
  });

  it('logs in, toggles a device card, shows ImpactBanner, and logs out', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /giriş yap/i }));

    expect(await screen.findByText('Yılmaz Ailesi Evi')).toBeInTheDocument();

    const acSwitch = screen.getByRole('switch', { name: /salon inverter klima/i });
    expect(acSwitch).toHaveAttribute('aria-checked', 'true');

    await user.click(acSwitch);

    expect(acSwitch).toHaveAttribute('aria-checked', 'false');
    expect(await screen.findByText('Etki Özeti')).toBeInTheDocument();
    expect(
      screen.getAllByText(/Salon Inverter Klima kapatıldı/).length
    ).toBeGreaterThanOrEqual(1);

    const logoutBtns = screen.getAllByRole('button', { name: /çıkış yap/i });
    await user.click(logoutBtns[0]);

    expect(
      await screen.findByRole('button', { name: /giriş yap/i })
    ).toBeInTheDocument();
  });
});
