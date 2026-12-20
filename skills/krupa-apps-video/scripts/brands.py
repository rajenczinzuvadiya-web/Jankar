"""The three KruPa apps. A project's config.py picks one with BRAND = 'jankar' | 'digitalhub' | 'dochub'.
Texts are the apps' own words (login / about pages, js/config.js). Change them here if an app changes its line."""
W_ = (255, 255, 255); NAVY = (30, 47, 107); KESARI = (217, 119, 28)
DIG_N, DIG_L = (108, 184, 255), (26, 111, 214)      # "Digital" / "Doc": on navy, on light
HUB_N, HUB_L = (244, 181, 106), KESARI               # "Hub": on navy, on light

BRANDS = {
    'jankar': dict(
        name='જાણકાર', speak='જાણકાર એપ', logo='jankar.png',
        wordmark_parts=[('જાણકાર', W_, NAVY)],
        url='jankar.krupadigitalhub.in', link='https://jankar.krupadigitalhub.in',
        line='યોજના, સહાય અને દાખલાની માહિતી, ગુજરાતીમાં',
        who='દરેક નાગરિક, ગામના લોકો, વડીલો, ખેડૂત, વિદ્યાર્થી',
        disclaimer=['જાણકાર ખાનગી એપ છે,', 'કોઈ સરકારી વિભાગની સત્તાવાર એપ નથી.',
                    'અહીંની માહિતી ફક્ત સમજ માટે છે.', 'અરજી પહેલાં સત્તાવાર સાઇટ કે કચેરીમાં ખાતરી કરો.'],
        short_note='માત્ર માહિતી માટે • જાણકાર સરકારી એપ નથી',
        whatsapp='https://whatsapp.com/channel/0029VbE9VRC1Hspq9Ol3zE0m'),   # જાણકારની પોતાની ચેનલ
    'digitalhub': dict(
        name='KruPa Digital Hub', speak='કૃપા ડિજિટલ હબ', logo='digitalhub.png',
        wordmark_parts=[('KruPa', W_, NAVY), ('Digital', DIG_N, DIG_L), ('Hub', HUB_N, HUB_L)],
        url='krupadigitalhub.in', link='https://www.krupadigitalhub.in',
        line='ફોર્મ, જરૂરી પુરાવા, પોર્ટલ અને કેલ્ક્યુલેટર — બધું એક જ જગ્યાએ',
        who='VCE અને તલાટી-કમ-મંત્રીશ્રી',
        disclaimer=['KruPa Digital Hub ખાનગી એપ છે,', 'કોઈ સરકારી વિભાગની સત્તાવાર એપ નથી.'],
        short_note='ખાનગી એપ • કોઈ સરકારી વિભાગની સત્તાવાર એપ નથી',
        whatsapp='https://whatsapp.com/channel/0029Vb9GJgjGJP8JOjAFHr3M'),
    'dochub': dict(
        name='KruPa Doc Hub', speak='કૃપા ડૉક હબ', logo='dochub.png',
        wordmark_parts=[('KruPa', W_, NAVY), ('Doc', DIG_N, DIG_L), ('Hub', HUB_N, HUB_L)],
        url='dochub.krupadigitalhub.in', link='https://dochub.krupadigitalhub.in',
        line='ડોક્યુમેન્ટનો ફોટો: સીધો, સાફ, A4 પર છાપવા તૈયાર',
        who='ઝેરોક્ષ, પ્રિન્ટ અને સ્કેનની દુકાન',
        disclaimer=None,          # a printing tool: no silent notice at the start
        short_note='ઝેરોક્ષ, પ્રિન્ટ અને સ્કેનની દુકાન માટે',
        whatsapp='https://whatsapp.com/channel/0029Vb9GJgjGJP8JOjAFHr3M'),
}

# One channel for all three apps (Digital Hub src/lib/content/social.ts)
CHANNEL = dict(
    handle='@krupadigitalhub', speak='કૃપા ડિજિટલ હબ',
    youtube='https://www.youtube.com/@krupadigitalhub', instagram='https://www.instagram.com/krupadigitalhub',
    facebook='https://www.facebook.com/krupadigitalhub', whatsapp='https://whatsapp.com/channel/0029Vb9GJgjGJP8JOjAFHr3M')
