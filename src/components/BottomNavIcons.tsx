import React from 'react';
import type { AdminTab } from '../types';

export function HomeUnfilledSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M192 379 L192 388 L199 394 L312 394 L319 388 L319 379 L312 373 L199 373 Z M57 177 L47 195 L42 216 L42 401 L44 413 L53 434 L58 441 L77 458 L89 464 L110 469 L401 469 L413 467 L434 458 L441 453 L458 434 L464 422 L469 401 L469 216 L467 204 L462 190 L454 177 L445 167 L295 49 L277 41 L258 38 L234 41 L216 49 L72 162 Z M73 192 L82 182 L230 66 L247 60 L264 60 L281 66 L430 183 L438 192 L444 203 L448 223 L448 393 L446 408 L441 420 L437 426 L420 441 L408 446 L394 448 L117 448 L103 446 L91 441 L85 437 L70 420 L65 408 L63 393 L63 223 L65 209 Z"
      />
    </svg>
  );
}

export function HomeFilledSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M57 169 L47 187 L42 208 L42 401 L44 413 L53 434 L58 441 L77 458 L89 464 L110 469 L401 469 L413 467 L434 458 L441 453 L458 434 L464 422 L469 401 L469 208 L467 196 L462 182 L454 169 L440 155 L297 57 L281 49 L263 45 L241 46 L225 51 L208 61 L75 152 Z M192 380 L199 373 L312 373 L318 378 L319 387 L312 394 L199 394 L193 389 Z"
      />
    </svg>
  );
}

export function MatchesUnfilledSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M313 0 L305 0 L301 2 L268 31 L241 64 L228 84 L216 107 L204 139 L197 171 L193 204 L192 253 L189 254 L176 248 L159 232 L152 221 L144 203 L137 175 L130 170 L125 170 L112 178 L92 201 L77 231 L68 264 L64 296 L64 339 L71 374 L78 394 L94 424 L117 453 L145 477 L181 497 L217 508 L236 511 L275 511 L294 508 L330 497 L360 481 L389 458 L413 430 L433 394 L444 358 L447 339 L447 301 L443 270 L433 233 L423 209 L409 183 L394 160 L352 103 L339 82 L329 61 L324 46 L320 26 L319 6 Z M270 311 L280 333 L303 366 L313 386 L319 411 L319 433 L315 448 L310 458 L292 478 L278 486 L269 489 L248 490 L233 486 L225 482 L205 464 L196 448 L193 438 L192 407 L198 386 L211 402 L222 408 L238 409 L242 406 L244 402 L245 369 L249 347 L257 328 L267 313 Z M299 32 L307 64 L322 96 L338 121 L389 192 L405 222 L413 241 L423 280 L426 307 L426 333 L420 366 L415 381 L405 402 L397 415 L381 435 L355 458 L326 475 L325 473 L334 458 L340 437 L341 416 L337 390 L332 375 L323 357 L302 327 L293 311 L289 299 L287 282 L281 277 L274 277 L263 285 L251 298 L243 309 L233 328 L225 356 L223 380 L222 381 L216 371 L212 356 L206 351 L200 351 L193 355 L184 365 L178 376 L171 402 L170 429 L173 446 L177 458 L186 473 L185 475 L156 458 L131 436 L114 415 L96 381 L89 358 L85 333 L86 289 L93 252 L106 220 L120 201 L122 203 L130 226 L138 240 L151 256 L165 267 L184 275 L204 277 L210 274 L213 268 L213 231 L217 181 L222 155 L228 135 L243 102 L260 75 L275 56 Z"
      />
    </svg>
  );
}

export function MatchesFilledSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M313 0 L305 0 L301 2 L268 31 L241 64 L228 84 L216 107 L204 139 L197 171 L193 204 L192 253 L189 254 L176 248 L159 232 L146 208 L137 175 L130 170 L125 170 L112 178 L101 189 L86 211 L73 243 L67 269 L64 296 L64 339 L67 358 L78 394 L94 424 L117 453 L145 477 L181 497 L217 508 L236 511 L275 511 L294 508 L330 497 L360 481 L389 458 L413 430 L433 394 L444 358 L447 339 L447 301 L443 270 L433 233 L423 209 L409 183 L387 150 L352 103 L339 82 L329 61 L324 46 L320 26 L319 6 Z M270 311 L280 333 L303 366 L313 386 L319 411 L319 433 L315 448 L310 458 L292 478 L272 488 L263 490 L248 490 L233 486 L225 482 L205 464 L196 448 L193 438 L192 407 L198 386 L211 402 L222 408 L238 409 L242 406 L244 402 L245 369 L249 347 L257 328 L267 313 Z"
      />
    </svg>
  );
}

export function WalletUnfilledSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M54 98 L37 125 L30 145 L27 161 L26 340 L29 362 L36 384 L49 407 L68 427 L81 436 L95 443 L109 448 L129 452 L350 453 L372 450 L397 442 L415 432 L436 413 L450 392 L458 372 L463 347 L463 312 L470 308 L478 300 L484 287 L485 229 L482 218 L478 211 L470 203 L463 199 L462 156 L454 128 L439 102 L419 82 L392 67 L372 61 L350 58 L141 58 L114 62 L91 70 L71 82 Z M377 246 L381 239 L394 229 L449 228 L453 233 L453 278 L449 283 L401 283 L394 281 L387 277 L380 270 L376 262 Z M79 119 L92 107 L110 97 L127 92 L142 90 L350 90 L368 93 L380 97 L399 108 L414 123 L426 145 L431 166 L432 195 L394 196 L377 201 L367 207 L355 219 L348 231 L344 244 L343 259 L345 271 L352 287 L359 296 L370 305 L391 314 L432 316 L430 351 L424 371 L414 388 L399 403 L390 409 L371 417 L349 421 L141 421 L115 416 L98 408 L87 400 L75 387 L65 369 L60 353 L58 338 L58 173 L63 147 L71 130 Z"
      />
      <path
        fill="currentColor"
        fillOpacity="0.55"
        d="M133 196 L139 204 L146 207 L281 207 L288 203 L291 198 L293 189 L287 179 L282 176 L146 176 L140 178 L134 185 Z"
      />
    </svg>
  );
}

export function WalletFilledSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        fillOpacity="0.55"
        fillRule="evenodd"
        d="M67 108 L58 120 L52 132 L52 135 L50 136 L46 148 L47 150 L44 158 L45 161 L43 164 L42 335 L44 353 L50 375 L61 395 L80 415 L90 422 L94 423 L95 425 L98 425 L107 430 L108 429 L109 431 L110 430 L123 434 L147 437 L357 436 L382 429 L383 430 L392 426 L393 424 L397 423 L414 412 L413 411 L417 409 L426 399 L439 377 L438 376 L443 364 L442 363 L447 340 L447 300 L398 300 L385 296 L370 285 L364 277 L359 264 L359 247 L361 240 L367 229 L380 217 L396 211 L447 211 L447 169 L439 134 L437 133 L433 122 L424 110 L410 96 L392 85 L391 86 L379 80 L357 75 L352 76 L349 74 L143 74 L130 77 L126 76 L115 80 L114 79 L102 83 L94 88 L93 87 Z M132 187 L136 180 L144 175 L282 175 L286 177 L293 185 L294 194 L291 201 L282 208 L144 208 L137 204 L132 196 Z"
      />
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M466 222 L462 217 L452 212 L396 213 L386 216 L372 226 L363 240 L360 254 L363 271 L369 281 L376 288 L394 297 L448 299 L455 298 L464 292 L469 281 L469 230 Z M134 188 L134 195 L137 201 L142 205 L149 207 L277 207 L285 204 L290 199 L292 194 L290 184 L284 178 L277 176 L149 176 L139 180 Z"
      />
    </svg>
  );
}

export function ProfileUnfilledSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <g id="style=linear">
        <g id="profile">
          <path
            id="vector"
            d="M12 11C14.4853 11 16.5 8.98528 16.5 6.5C16.5 4.01472 14.4853 2 12 2C9.51472 2 7.5 4.01472 7.5 6.5C7.5 8.98528 9.51472 11 12 11Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            id="rec"
            d="M5 18.5714C5 16.0467 7.0467 14 9.57143 14H14.4286C16.9533 14 19 16.0467 19 18.5714C19 20.465 17.465 22 15.5714 22H8.42857C6.53502 22 5 20.465 5 18.5714Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </g>
      </g>
    </svg>
  );
}

export function ProfileFilledSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path
        d="M12 11C14.4853 11 16.5 8.98528 16.5 6.5C16.5 4.01472 14.4853 2 12 2C9.51472 2 7.5 4.01472 7.5 6.5C7.5 8.98528 9.51472 11 12 11Z"
        fill="currentColor"
      />
      <path
        d="M5 18.5714C5 16.0467 7.0467 14 9.57143 14H14.4286C16.9533 14 19 16.0467 19 18.5714C19 20.465 17.465 22 15.5714 22H8.42857C6.53502 22 5 20.465 5 18.5714Z"
        fill="currentColor"
      />
    </svg>
  );
}

interface BottomNavBarProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  adminPhotoUrl?: string;
}

const NAV_ITEMS: Array<{ id: AdminTab; label: string; ariaLabel: string }> = [
  { id: 'home', label: 'Home', ariaLabel: 'Home Dashboard' },
  { id: 'matches', label: 'Matches', ariaLabel: 'Matches Management' },
  { id: 'wallet', label: 'Wallet', ariaLabel: 'Wallet Management' },
  { id: 'profile', label: 'Profile', ariaLabel: 'Profile Management' },
];

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onSelectTab,
  adminPhotoUrl,
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [adminPhotoUrl]);

  return (
    <nav
      aria-label="Primary Admin Navigation"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-[#EBEBEB] dark:border-[#2E2E2E] bg-white/95 dark:bg-black/95 backdrop-blur-xl md:bottom-4 md:left-1/2 md:-translate-x-1/2 md:inset-x-auto md:w-[440px] md:rounded-2xl md:border md:border-[#EBEBEB] dark:md:border-[#2E2E2E] geist-shadow-menu"
    >
      <div className="grid grid-cols-4 h-16 px-2 items-center">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-label={item.ariaLabel}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex flex-col items-center justify-center h-12 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] dark:focus-visible:ring-[#EDEDED] ${
                isActive
                  ? 'text-[#171717] dark:text-[#EDEDED]'
                  : 'text-[#8F8F8F] hover:text-[#171717] dark:text-[#7D7D7D] dark:hover:text-[#EDEDED]'
              }`}
            >
              <span
                key={`${item.id}-${isActive ? 'active' : 'idle'}`}
                className={`flex items-center justify-center ${isActive ? 'nav-icon-morph' : ''}`}
              >
                {item.id === 'home' &&
                  (isActive ? <HomeFilledSvg className="w-6 h-6" /> : <HomeUnfilledSvg className="w-6 h-6" />)}
                {item.id === 'matches' &&
                  (isActive ? <MatchesFilledSvg className="w-6 h-6" /> : <MatchesUnfilledSvg className="w-6 h-6" />)}
                {item.id === 'wallet' &&
                  (isActive ? <WalletFilledSvg className="w-6 h-6" /> : <WalletUnfilledSvg className="w-6 h-6" />)}
                {item.id === 'profile' &&
                  (adminPhotoUrl && !imgFailed ? (
                    <img
                      src={adminPhotoUrl}
                      alt="Admin avatar"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-7 h-7 rounded-full object-cover"
                    />
                  ) : isActive ? (
                    <ProfileFilledSvg className="w-6 h-6" />
                  ) : (
                    <ProfileUnfilledSvg className="w-6 h-6" />
                  ))}
              </span>
              {isActive && (
                <span className="nav-label-enter mt-0.5 text-[11px] font-semibold tracking-tight leading-none whitespace-nowrap shrink-0">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
